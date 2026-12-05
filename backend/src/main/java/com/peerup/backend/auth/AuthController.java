package com.peerup.backend.auth;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService auth;

    private final PasswordRecovery recovery;

    public AuthController(AuthService auth, PasswordRecovery recovery) {
        this.recovery = recovery;
        this.auth = auth;
    }

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return auth.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return auth.login(request);
    }

    record RecoveryAddress(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Email
            @jakarta.validation.constraints.Size(max=320) String email) {}
    record NewPassword(@jakarta.validation.constraints.NotNull @jakarta.validation.constraints.Pattern(regexp="[A-Za-z0-9_-]{43}") String token,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(min=12,max=128) String password) {}

    @PostMapping("/forgot-password")
    public ResponseEntity<Void> forgot(@Valid @RequestBody RecoveryAddress body) {
        recovery.request(body.email());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> reset(@Valid @RequestBody NewPassword body) {
        recovery.reset(body.token(), body.password());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public CurrentUser me(@AuthenticationPrincipal CurrentUser user) {
        return user;
    }

    @PatchMapping("/me")
    public CurrentUser updateProfile(@AuthenticationPrincipal CurrentUser user,
            @Valid @RequestBody UpdateProfileRequest request) {
        return auth.updateProfile(user, request);
    }

    @PostMapping("/mentor-request")
    public CurrentUser requestMentorRole(@AuthenticationPrincipal CurrentUser user) {
        return auth.requestMentorRole(user);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestHeader("Authorization") String authorization) {
        auth.logout(authorization.substring(7));
        return ResponseEntity.noContent().build();
    }
}
