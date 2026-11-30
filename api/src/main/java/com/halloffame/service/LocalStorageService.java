package com.halloffame.service;

import com.halloffame.config.AppProperties;
import com.halloffame.exception.BadRequestException;
import com.halloffame.exception.ResourceNotFoundException;
import java.io.IOException;
import java.net.MalformedURLException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class LocalStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(LocalStorageService.class);
    private static final Pattern SAFE_FILENAME = Pattern.compile("^[a-f0-9-]+\\.(png|jpg|webp|gif)$");

    private final Path rootDir;
    private final long maxUploadBytes;
    private final String supabaseUrl;
    private final String supabaseServiceRoleKey;
    private final String supabaseBucket;
    private final HttpClient httpClient;

    public LocalStorageService(AppProperties properties) {
        var storage = properties.storage();
        this.rootDir = Path.of(storage.localDir()).toAbsolutePath().normalize();
        this.maxUploadBytes = storage.maxUploadBytes();
        this.supabaseUrl = storage.supabaseUrl() == null ? "" : storage.supabaseUrl().trim().replaceAll("/+$", "");
        this.supabaseServiceRoleKey = storage.supabaseServiceRoleKey() == null ? "" : storage.supabaseServiceRoleKey().trim();
        this.supabaseBucket = (storage.supabaseBucket() == null || storage.supabaseBucket().isBlank())
            ? "posters"
            : storage.supabaseBucket().trim();
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
        try {
            Files.createDirectories(this.rootDir);
        } catch (IOException e) {
            throw new IllegalStateException("Could not initialize upload directory", e);
        }
        if (isSupabaseStorageEnabled()) {
            log.info("Supabase Storage enabled for uploads (bucket={})", this.supabaseBucket);
        }
    }

    private boolean isSupabaseStorageEnabled() {
        return !supabaseUrl.isEmpty() && !supabaseServiceRoleKey.isEmpty();
    }

    @Override
    public StoredFile storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please select an image file to upload.");
        }
        if (file.getSize() > maxUploadBytes) {
            throw new BadRequestException("Image exceeds maximum allowed size of " + (maxUploadBytes / (1024 * 1024)) + " MB.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("Failed to read uploaded file.");
        }

        ImageFormat format = detectFormat(bytes, Math.min(bytes.length, 12));
        if (format == null) {
            throw new BadRequestException("Only PNG, JPEG, WebP, and GIF images are allowed.");
        }

        String filename = UUID.randomUUID() + "." + format.ext();

        if (isSupabaseStorageEnabled()) {
            return uploadToSupabaseStorage(filename, bytes, format);
        }

        Path target = rootDir.resolve(filename).normalize();
        if (!target.startsWith(rootDir)) {
            throw new BadRequestException("Invalid target path.");
        }

        try {
            Files.write(target, bytes);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to store uploaded file.", e);
        }

        return new StoredFile(filename, "/api/uploads/" + filename, format.mime(), bytes.length);
    }

    private StoredFile uploadToSupabaseStorage(String filename, byte[] bytes, ImageFormat format) {
        String uploadEndpoint = supabaseUrl + "/storage/v1/object/" + supabaseBucket + "/" + filename;
        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(uploadEndpoint))
            .timeout(Duration.ofSeconds(20))
            .header("Authorization", "Bearer " + supabaseServiceRoleKey)
            .header("apikey", supabaseServiceRoleKey)
            .header("Content-Type", format.mime())
            .header("x-upsert", "true")
            .POST(HttpRequest.BodyPublishers.ofByteArray(bytes))
            .build();

        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Supabase Storage upload failed ({}): {}", response.statusCode(), response.body());
                throw new IllegalStateException("Failed to upload image to Supabase Storage.");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Image upload to Supabase Storage was interrupted.", e);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to reach Supabase Storage.", e);
        }

        String publicUrl = supabaseUrl + "/storage/v1/object/public/" + supabaseBucket + "/" + filename;
        return new StoredFile(filename, publicUrl, format.mime(), bytes.length);
    }

    @Override
    public LoadedFile loadImage(String filename) {
        if (filename == null || !SAFE_FILENAME.matcher(filename).matches()) {
            throw new ResourceNotFoundException("Image not found");
        }
        Path target = rootDir.resolve(filename).normalize();
        if (!target.startsWith(rootDir) || !Files.isRegularFile(target)) {
            throw new ResourceNotFoundException("Image not found");
        }
        try {
            Resource resource = new UrlResource(target.toUri());
            String mime = switch (filename.substring(filename.lastIndexOf('.') + 1)) {
                case "png" -> "image/png";
                case "jpg" -> "image/jpeg";
                case "webp" -> "image/webp";
                case "gif" -> "image/gif";
                default -> "application/octet-stream";
            };
            return new LoadedFile(resource, mime);
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Image not found");
        }
    }

    private record ImageFormat(String ext, String mime) {}

    private static ImageFormat detectFormat(byte[] b, int len) {
        if (len >= 8
            && (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
            && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return new ImageFormat("png", "image/png");
        }
        if (len >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return new ImageFormat("jpg", "image/jpeg");
        }
        if (len >= 6 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8'
            && (b[4] == '7' || b[4] == '9') && b[5] == 'a') {
            return new ImageFormat("gif", "image/gif");
        }
        if (len >= 12
            && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
            && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return new ImageFormat("webp", "image/webp");
        }
        return null;
    }
}
