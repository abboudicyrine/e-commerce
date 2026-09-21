package com.ecommerce.common.storage;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class LocalFileStorageServiceTest {

    @TempDir
    Path tempUploadDir;

    private LocalFileStorageService storageService;

    @BeforeEach
    void setUp() {
        storageService = new LocalFileStorageService(tempUploadDir.toString());
    }

    @Test
    @DisplayName("Should store product image and create product directory automatically")
    void shouldStoreProductImageSuccessfully() throws IOException {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "wallet.jpg",
                "image/jpeg",
                "sample-image-content".getBytes()
        );

        String relativePath = storageService.storeProductImage(15L, file);

        assertNotNull(relativePath);
        assertTrue(relativePath.startsWith("products/15/"));
        assertTrue(relativePath.endsWith(".jpg"));

        Path storedFile = tempUploadDir.resolve(relativePath);
        assertTrue(Files.exists(storedFile));
        assertEquals("sample-image-content", Files.readString(storedFile));
    }

    @Test
    @DisplayName("Should preserve authorized extensions (.png, .webp)")
    void shouldPreserveAuthorizedExtensions() {
        MockMultipartFile pngFile = new MockMultipartFile(
                "file",
                "picture.png",
                "image/png",
                "png-content".getBytes()
        );
        String pngPath = storageService.storeProductImage(1L, pngFile);
        assertTrue(pngPath.endsWith(".png"));

        MockMultipartFile webpFile = new MockMultipartFile(
                "file",
                "picture.webp",
                "image/webp",
                "webp-content".getBytes()
        );
        String webpPath = storageService.storeProductImage(1L, webpFile);
        assertTrue(webpPath.endsWith(".webp"));
    }

    @Test
    @DisplayName("Should load stored file as Resource")
    void shouldLoadStoredFile() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "photo.jpg",
                "image/jpeg",
                "photo-bytes".getBytes()
        );
        String relativePath = storageService.storeProductImage(10L, file);

        Resource resource = storageService.load(relativePath);

        assertNotNull(resource);
        assertTrue(resource.exists());
        assertTrue(resource.isReadable());
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when loading non-existent file")
    void shouldThrowWhenLoadingNonExistentFile() {
        assertThrows(ResourceNotFoundException.class, () -> storageService.load("products/10/unknown.jpg"));
    }

    @Test
    @DisplayName("Should delete physical file successfully")
    void shouldDeleteFileSuccessfully() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "to-delete.jpg",
                "image/jpeg",
                "delete-me".getBytes()
        );
        String relativePath = storageService.storeProductImage(5L, file);
        Path physicalPath = tempUploadDir.resolve(relativePath);
        assertTrue(Files.exists(physicalPath));

        storageService.delete(relativePath);

        assertFalse(Files.exists(physicalPath));
    }

    @Test
    @DisplayName("Should reject empty file")
    void shouldRejectEmptyFile() {
        MockMultipartFile emptyFile = new MockMultipartFile(
                "file",
                "empty.jpg",
                "image/jpeg",
                new byte[0]
        );

        BusinessException ex = assertThrows(BusinessException.class, () -> storageService.storeProductImage(1L, emptyFile));
        assertTrue(ex.getMessage().contains("empty"));
    }

    @Test
    @DisplayName("Should reject unauthorized file type and extension (.pdf, .exe)")
    void shouldRejectUnauthorizedTypes() {
        MockMultipartFile pdfFile = new MockMultipartFile(
                "file",
                "doc.pdf",
                "application/pdf",
                "pdf-content".getBytes()
        );

        assertThrows(BusinessException.class, () -> storageService.storeProductImage(1L, pdfFile));

        MockMultipartFile fakeExe = new MockMultipartFile(
                "file",
                "virus.exe",
                "image/jpeg",
                "fake-content".getBytes()
        );

        assertThrows(BusinessException.class, () -> storageService.storeProductImage(1L, fakeExe));
    }

    @Test
    @DisplayName("Should reject file exceeding 5 MB")
    void shouldRejectFileExceedingMaxSize() {
        byte[] largeBytes = new byte[5 * 1024 * 1024 + 1];
        MockMultipartFile largeFile = new MockMultipartFile(
                "file",
                "large.jpg",
                "image/jpeg",
                largeBytes
        );

        BusinessException ex = assertThrows(BusinessException.class, () -> storageService.storeProductImage(1L, largeFile));
        assertTrue(ex.getMessage().contains("5 MB"));
    }

    @Test
    @DisplayName("Should protect against path traversal")
    void shouldProtectAgainstPathTraversal() {
        assertThrows(BusinessException.class, () -> storageService.load("../../etc/passwd"));
    }
}
