package com.peerup.backend.auth;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class SuperadminBootstrap implements ApplicationRunner {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final String email;
    private final String password;

    public SuperadminBootstrap(UserRepository users, PasswordEncoder passwords,
            @Value("${app.superadmin.email:}") String email,
            @Value("${app.superadmin.password:}") String password) {
        this.users = users;
        this.passwords = passwords;
        this.email = email.strip().toLowerCase(Locale.ROOT);
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() && password.isBlank()) return;
        if (email.isBlank() || password.isBlank() || password.length() < 12 ||
                password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalStateException("SUPERADMIN_EMAIL and a password of 12–72 bytes are required together");
        }
        if (users.existsByRole(Role.SUPERADMIN)) return;
        if (users.existsByEmail(email)) {
            throw new IllegalStateException("Superadmin email already belongs to another account");
        }
        users.save(new UserEntity(email, "Суперадмин", passwords.encode(password), Role.SUPERADMIN));
    }
}
