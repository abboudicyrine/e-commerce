package com.ecommerce.common.response;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class ApiResponseTest {

    @Test
    void shouldCreateSuccessResponseWithData() {
        ApiResponse<String> response = ApiResponse.success("sample_data");

        assertTrue(response.isSuccess());
        assertEquals("Operation successful", response.getMessage());
        assertEquals("sample_data", response.getData());
    }

    @Test
    void shouldCreateSuccessResponseWithMessageAndData() {
        ApiResponse<Integer> response = ApiResponse.success("Custom message", 42);

        assertTrue(response.isSuccess());
        assertEquals("Custom message", response.getMessage());
        assertEquals(42, response.getData());
    }

    @Test
    void shouldCreateSuccessResponseWithMessageOnly() {
        ApiResponse<Void> response = ApiResponse.successMessage("Deleted successfully");

        assertTrue(response.isSuccess());
        assertEquals("Deleted successfully", response.getMessage());
        assertNull(response.getData());
    }

    @Test
    void shouldCreateEmptySuccessResponse() {
        ApiResponse<Void> response = ApiResponse.empty();

        assertTrue(response.isSuccess());
        assertEquals("Operation successful", response.getMessage());
        assertNull(response.getData());
    }

    @Test
    void shouldCreateApiErrorCorrectly() {
        ApiError error = ApiError.of("Something went wrong", "/api/v1/test");

        assertFalse(error.isSuccess());
        assertEquals("Something went wrong", error.getMessage());
        assertEquals("/api/v1/test", error.getPath());
        assertNotNull(error.getTimestamp());
        assertNull(error.getErrors());
    }

    @Test
    void shouldCreateApiErrorWithFieldErrors() {
        Map<String, String> fieldErrors = Map.of("email", "must not be blank");
        ApiError error = ApiError.of("Validation failed", "/api/v1/test", fieldErrors);

        assertFalse(error.isSuccess());
        assertEquals("Validation failed", error.getMessage());
        assertEquals("/api/v1/test", error.getPath());
        assertEquals(fieldErrors, error.getErrors());
    }
}
