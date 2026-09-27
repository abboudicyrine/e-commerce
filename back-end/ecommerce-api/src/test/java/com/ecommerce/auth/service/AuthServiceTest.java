package com.ecommerce.auth.service;

import com.ecommerce.auth.dto.AdminUserDto;
import com.ecommerce.auth.dto.LoginRequest;
import com.ecommerce.auth.dto.LoginResponse;
import com.ecommerce.auth.entity.AdminUser;
import com.ecommerce.auth.repository.AdminUserRepository;
import com.ecommerce.security.jwt.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private AdminUserRepository adminUserRepository;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    private AdminUser adminUser;
    private UserDetails userDetails;

    @BeforeEach
    void setUp() {
        adminUser = AdminUser.builder()
                .id(1L)
                .email("admin@ecommerce.local")
                .password("$2a$10$hashedpassword")
                .active(true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        userDetails = new User(
                adminUser.getEmail(),
                adminUser.getPassword(),
                Collections.emptyList()
        );
    }

    @Test
    @DisplayName("Should successfully login and return LoginResponse")
    void shouldLoginSuccessfully() {
        LoginRequest request = LoginRequest.builder()
                .email("admin@ecommerce.local")
                .password("Admin1234!")
                .build();

        Authentication auth = mock(Authentication.class);
        when(auth.getPrincipal()).thenReturn(userDetails);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(auth);
        when(adminUserRepository.findByEmailIgnoreCase("admin@ecommerce.local")).thenReturn(Optional.of(adminUser));
        when(jwtService.generateToken(userDetails)).thenReturn("jwt.token.here");
        when(jwtService.getExpirationTime()).thenReturn(86400000L);

        LoginResponse response = authService.login(request);

        assertNotNull(response);
        assertEquals("jwt.token.here", response.getToken());
        assertEquals("Bearer", response.getTokenType());
        assertEquals(86400000L, response.getExpiresIn());
        assertEquals(1L, response.getAdminId());
        assertEquals("admin@ecommerce.local", response.getEmail());
    }

    @Test
    @DisplayName("Should propagate BadCredentialsException on invalid credentials")
    void shouldFailOnBadCredentials() {
        LoginRequest request = LoginRequest.builder()
                .email("admin@ecommerce.local")
                .password("WrongPassword")
                .build();

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        assertThrows(BadCredentialsException.class, () -> authService.login(request));
        verify(jwtService, never()).generateToken(any(UserDetails.class));
    }

    @Test
    @DisplayName("Should get current admin details")
    void shouldGetCurrentAdmin() {
        when(adminUserRepository.findByEmailIgnoreCase("admin@ecommerce.local")).thenReturn(Optional.of(adminUser));

        AdminUserDto dto = authService.getCurrentAdmin("admin@ecommerce.local");

        assertNotNull(dto);
        assertEquals(1L, dto.getId());
        assertEquals("admin@ecommerce.local", dto.getEmail());
        assertTrue(dto.isActive());
    }
}
