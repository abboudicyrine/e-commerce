package com.ecommerce.security.service;

import com.ecommerce.auth.entity.AdminUser;
import com.ecommerce.auth.repository.AdminUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminUserDetailsServiceTest {

    @Mock
    private AdminUserRepository adminUserRepository;

    @InjectMocks
    private AdminUserDetailsService adminUserDetailsService;

    private AdminUser adminUser;

    @BeforeEach
    void setUp() {
        adminUser = AdminUser.builder()
                .id(1L)
                .email("admin@test.com")
                .password("$2a$10$hashedpassword")
                .active(true)
                .build();
    }

    @Test
    @DisplayName("Should load active user by username")
    void shouldLoadUserByUsername() {
        when(adminUserRepository.findByEmailIgnoreCase("admin@test.com")).thenReturn(Optional.of(adminUser));

        UserDetails userDetails = adminUserDetailsService.loadUserByUsername("admin@test.com");

        assertNotNull(userDetails);
        assertEquals("admin@test.com", userDetails.getUsername());
        assertEquals("$2a$10$hashedpassword", userDetails.getPassword());
        assertTrue(userDetails.isEnabled());
        assertTrue(userDetails.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")));
    }

    @Test
    @DisplayName("Should throw UsernameNotFoundException when user not found")
    void shouldThrowWhenUserNotFound() {
        when(adminUserRepository.findByEmailIgnoreCase("unknown@test.com")).thenReturn(Optional.empty());

        assertThrows(UsernameNotFoundException.class, () -> adminUserDetailsService.loadUserByUsername("unknown@test.com"));
    }

    @Test
    @DisplayName("Should throw DisabledException when user is inactive")
    void shouldThrowWhenUserInactive() {
        adminUser.setActive(false);
        when(adminUserRepository.findByEmailIgnoreCase("admin@test.com")).thenReturn(Optional.of(adminUser));

        assertThrows(DisabledException.class, () -> adminUserDetailsService.loadUserByUsername("admin@test.com"));
    }
}
