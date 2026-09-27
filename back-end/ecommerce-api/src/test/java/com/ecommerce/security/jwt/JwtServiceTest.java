package com.ecommerce.security.jwt;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private JwtService jwtService;
    private static final String SECRET_KEY = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";
    private static final long EXPIRATION = 3600000; // 1 hour

    @BeforeEach
    void setUp() {
        jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "secretKey", SECRET_KEY);
        ReflectionTestUtils.setField(jwtService, "jwtExpiration", EXPIRATION);
    }

    @Test
    @DisplayName("Should generate a valid token and extract username")
    void shouldGenerateAndExtractUsername() {
        UserDetails user = new User("admin@test.com", "password", Collections.singletonList(new SimpleGrantedAuthority("ROLE_ADMIN")));

        String token = jwtService.generateToken(user);

        assertNotNull(token);
        assertEquals("admin@test.com", jwtService.extractUsername(token));
        assertTrue(jwtService.isTokenValid(token, user));
    }

    @Test
    @DisplayName("Should detect invalid token for different user")
    void shouldDetectInvalidUser() {
        UserDetails user1 = new User("admin@test.com", "password", Collections.singletonList(new SimpleGrantedAuthority("ROLE_ADMIN")));
        UserDetails user2 = new User("other@test.com", "password", Collections.singletonList(new SimpleGrantedAuthority("ROLE_ADMIN")));

        String token = jwtService.generateToken(user1);

        assertFalse(jwtService.isTokenValid(token, user2));
    }

    @Test
    @DisplayName("Should detect expired token")
    void shouldDetectExpiredToken() {
        // Create token with -1ms expiration
        ReflectionTestUtils.setField(jwtService, "jwtExpiration", -1000L);
        UserDetails user = new User("admin@test.com", "password", Collections.singletonList(new SimpleGrantedAuthority("ROLE_ADMIN")));

        String token = jwtService.generateToken(user);

        assertTrue(jwtService.isTokenExpired(token));
    }
}
