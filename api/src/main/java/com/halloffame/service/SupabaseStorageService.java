package com.halloffame.service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.multipart.MultipartFile;

/**
 * Supabase Storage implementation of {@link StorageService}.
 * Uploads validated images to a public Supabase Storage bucket and returns permanent CDN URLs,
 * while delegating legacy {@code /api/uploads/{filename}} reads to {@link LocalStorageService}.
 */
public class SupabaseStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(SupabaseStorageService.class);

    private final String supabaseUrl;
    private final String serviceRoleKey;
    private final String bucket;
    private final long maxUploadBytes;
    private final LocalStorageService localFallback;
    private final HttpClient httpClient;

    public SupabaseStorageService(
        String supabaseUrl,
        String serviceRoleKey,
        String bucket,
        long maxUploadBytes,
        LocalStorageService localFallback
    ) {
        this.supabaseUrl = supabaseUrl.trim().replaceAll("/+$", "");
        this.serviceRoleKey = serviceRoleKey.trim();
        this.bucket = (bucket == null || bucket.isBlank()) ? "posters" : bucket.trim();
        this.maxUploadBytes = maxUploadBytes;
        this.localFallback = localFallback;
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    }

    @Override
    public StoredFile storeImage(MultipartFile file) {
        ImageValidation.ValidatedImage image = ImageValidation.validate(file, maxUploadBytes);
        String uploadEndpoint = supabaseUrl + "/storage/v1/object/" + bucket + "/" + image.filename();

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(uploadEndpoint))
            .timeout(Duration.ofSeconds(20))
            .header("Authorization", "Bearer " + serviceRoleKey)
            .header("apikey", serviceRoleKey)
            .header("Content-Type", image.mimeType())
            .header("x-upsert", "true")
            .POST(HttpRequest.BodyPublishers.ofByteArray(image.bytes()))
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

        String publicUrl = supabaseUrl + "/storage/v1/object/public/" + bucket + "/" + image.filename();
        return new StoredFile(image.filename(), publicUrl, image.mimeType(), image.bytes().length);
    }

    @Override
    public LoadedFile loadImage(String filename) {
        return localFallback.loadImage(filename);
    }
}
