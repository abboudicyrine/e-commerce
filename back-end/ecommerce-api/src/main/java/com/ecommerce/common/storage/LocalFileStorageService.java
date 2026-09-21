package com.ecommerce.common.storage;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class LocalFileStorageService {

    private static final Logger log = LoggerFactory.getLogger(LocalFileStorageService.class);

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            ".jpg",
            ".jpeg",
            ".png",
            ".webp"
    );

    private final Path rootPath;

    public LocalFileStorageService(@Value("${app.upload.dir:./uploads}") String uploadDir) {
        this.rootPath = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public String storeProductImage(Long productId, MultipartFile file) {
        validateFile(file);

        if (productId == null || productId <= 0) {
            throw new BusinessException("Invalid product ID for image storage");
        }

        String extension = extractAndValidateExtension(file.getOriginalFilename());
        String generatedFileName = UUID.randomUUID() + extension;

        Path targetDir = rootPath.resolve("products").resolve(String.valueOf(productId)).normalize();
        validatePathTraversal(targetDir, rootPath);

        try {
            Files.createDirectories(targetDir);
            Path targetFilePath = targetDir.resolve(generatedFileName).normalize();
            validatePathTraversal(targetFilePath, targetDir);

            Files.copy(file.getInputStream(), targetFilePath, StandardCopyOption.REPLACE_EXISTING);
            log.info("Saved product image successfully at: {}", targetFilePath);

            // Relative OS-independent path
            return "products/" + productId + "/" + generatedFileName;
        } catch (IOException e) {
            log.error("Failed to store product image for product {}: {}", productId, e.getMessage());
            throw new BusinessException("Failed to store image file: " + e.getMessage());
        }
    }

    public Resource load(String relativePath) {
        if (relativePath == null || relativePath.trim().isEmpty()) {
            throw new BusinessException("File path cannot be empty");
        }

        Path filePath = rootPath.resolve(relativePath).normalize();
        validatePathTraversal(filePath, rootPath);

        try {
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new ResourceNotFoundException("Image file not found: " + relativePath);
            }
        } catch (MalformedURLException e) {
            throw new BusinessException("Invalid file URL: " + e.getMessage());
        }
    }

    public void delete(String relativePath) {
        if (relativePath == null || relativePath.trim().isEmpty()) {
            return;
        }

        Path filePath = rootPath.resolve(relativePath).normalize();
        validatePathTraversal(filePath, rootPath);

        try {
            boolean deleted = Files.deleteIfExists(filePath);
            if (deleted) {
                log.info("Deleted physical image file: {}", filePath);
            }
        } catch (IOException e) {
            log.warn("Failed to delete physical image file {}: {}", filePath, e.getMessage());
        }
    }

    public String determineContentType(String fileName) {
        if (fileName == null) {
            return "application/octet-stream";
        }
        String lower = fileName.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            return "image/jpeg";
        } else if (lower.endsWith(".png")) {
            return "image/png";
        } else if (lower.endsWith(".webp")) {
            return "image/webp";
        }
        return "application/octet-stream";
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Image file cannot be empty");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BusinessException("File size exceeds maximum allowed limit of 5 MB");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_MIME_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new BusinessException("Invalid image MIME type. Allowed types are: image/jpeg, image/png, image/webp");
        }
    }

    private String extractAndValidateExtension(String originalFilename) {
        if (originalFilename == null || originalFilename.lastIndexOf('.') == -1) {
            throw new BusinessException("Image file must have a valid extension (.jpg, .jpeg, .png, .webp)");
        }

        String extension = originalFilename.substring(originalFilename.lastIndexOf('.')).toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new BusinessException("Invalid file extension: " + extension + ". Allowed: .jpg, .jpeg, .png, .webp");
        }
        return extension;
    }

    private void validatePathTraversal(Path target, Path expectedParent) {
        if (!target.startsWith(expectedParent)) {
            throw new BusinessException("Invalid file path: path traversal detected");
        }
    }
}
