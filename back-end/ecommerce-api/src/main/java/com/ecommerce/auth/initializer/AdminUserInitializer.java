package com.ecommerce.auth.initializer;

import com.ecommerce.auth.entity.AdminUser;
import com.ecommerce.auth.repository.AdminUserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AdminUserInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminUserInitializer.class);

    private final AdminUserRepository adminUserRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.initial-email:admin@ecommerce.local}")
    private String initialEmail;

    @Value("${app.admin.initial-password:Admin1234!}")
    private String initialPassword;

    @Override
    public void run(String... args) {
        String normalizedEmail = initialEmail.trim().toLowerCase();
        if (!adminUserRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            AdminUser admin = AdminUser.builder()
                    .email(normalizedEmail)
                    .password(passwordEncoder.encode(initialPassword))
                    .active(true)
                    .build();
            adminUserRepository.save(admin);
            log.info("Initialized default administrator account for email: {}", normalizedEmail);
        } else {
            log.info("Administrator account already exists for email: {}", normalizedEmail);
        }
    }
}
