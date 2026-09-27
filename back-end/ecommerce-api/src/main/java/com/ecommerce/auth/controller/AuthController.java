package com.ecommerce.auth.controller;

import com.ecommerce.auth.dto.AdminUserDto;
import com.ecommerce.auth.dto.LoginRequest;
import com.ecommerce.auth.dto.LoginResponse;
import com.ecommerce.auth.service.AuthService;
import com.ecommerce.common.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(@Valid @RequestBody LoginRequest request) {
        LoginResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.success("Connexion réussie", response));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<AdminUserDto>> getCurrentAdmin(Authentication authentication) {
        AdminUserDto dto = authService.getCurrentAdmin(authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(dto));
    }
}
