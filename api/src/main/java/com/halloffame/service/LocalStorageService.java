package com.halloffame.service;

import com.halloffame.exception.BadRequestException;
import com.halloffame.exception.ResourceNotFoundException;
import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.web.multipart.MultipartFile;

/**
 * Local filesystem implementation of {@link StorageService}.
 * Used automatically in local development and tests when Supabase Storage is not configured.
 */
public class LocalStorageService implements StorageService {

    private final Path rootDir;
    private final long maxUploadBytes;

    public LocalStorageService(String localDir, long maxUploadBytes) {
        this.rootDir = Path.of(localDir).toAbsolutePath().normalize();
        this.maxUploadBytes = maxUploadBytes;
        try {
            Files.createDirectories(this.rootDir);
        } catch (IOException e) {
            throw new IllegalStateException("Could not initialize upload directory", e);
        }
    }

    @Override
    public StoredFile storeImage(MultipartFile file) {
        ImageValidation.ValidatedImage image = ImageValidation.validate(file, maxUploadBytes);
        Path target = rootDir.resolve(image.filename()).normalize();
        if (!target.startsWith(rootDir)) {
            throw new BadRequestException("Invalid target path.");
        }

        try {
            Files.write(target, image.bytes());
        } catch (IOException e) {
            throw new IllegalStateException("Failed to store uploaded file.", e);
        }

        return new StoredFile(
            image.filename(),
            "/api/uploads/" + image.filename(),
            image.mimeType(),
            image.bytes().length
        );
    }

    @Override
    public LoadedFile loadImage(String filename) {
        if (filename == null || !ImageValidation.SAFE_FILENAME.matcher(filename).matches()) {
            throw new ResourceNotFoundException("Image not found");
        }
        Path target = rootDir.resolve(filename).normalize();
        if (!target.startsWith(rootDir) || !Files.isRegularFile(target)) {
            throw new ResourceNotFoundException("Image not found");
        }
        try {
            Resource resource = new UrlResource(target.toUri());
            return new LoadedFile(resource, ImageValidation.mimeTypeForExtension(filename));
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Image not found");
        }
    }
}
