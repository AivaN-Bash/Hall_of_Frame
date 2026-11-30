package com.halloffame.service;

import com.halloffame.exception.BadRequestException;
import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.web.multipart.MultipartFile;

/**
 * Shared validation and magic-byte format detection for uploaded images.
 * Never trusts client-supplied MIME types or extensions.
 */
final class ImageValidation {

    static final Pattern SAFE_FILENAME = Pattern.compile("^[a-f0-9-]+\\.(png|jpg|webp|gif)$");

    private ImageValidation() {}

    record ValidatedImage(String filename, byte[] bytes, String mimeType) {}

    private record ImageFormat(String extension, String mimeType) {}

    static ValidatedImage validate(MultipartFile file, long maxUploadBytes) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please select an image file to upload.");
        }
        if (file.getSize() > maxUploadBytes) {
            long maxMb = Math.max(1, maxUploadBytes / (1024 * 1024));
            throw new BadRequestException("Image exceeds maximum allowed size of " + maxMb + " MB.");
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

        String filename = UUID.randomUUID() + "." + format.extension();
        return new ValidatedImage(filename, bytes, format.mimeType());
    }

    static String mimeTypeForExtension(String filename) {
        return switch (filename.substring(filename.lastIndexOf('.') + 1)) {
            case "png" -> "image/png";
            case "jpg" -> "image/jpeg";
            case "webp" -> "image/webp";
            case "gif" -> "image/gif";
            default -> "application/octet-stream";
        };
    }

    private static ImageFormat detectFormat(byte[] b, int len) {
        if (len >= 8
            && (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
            && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return new ImageFormat("png", "image/png");
        }
        if (len >= 3
            && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return new ImageFormat("jpg", "image/jpeg");
        }
        if (len >= 6
            && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8'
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
