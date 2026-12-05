package com.peerup.backend.auth;

import java.util.List;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/users")
public class AdminController {
    private final AuthService auth;

    public AdminController(AuthService auth) {
        this.auth = auth;
    }

    @GetMapping
    public List<CurrentUser> users(@AuthenticationPrincipal CurrentUser actor) {
        return auth.users(actor);
    }

    @PatchMapping("/{id}/role")
    public CurrentUser changeRole(@AuthenticationPrincipal CurrentUser actor, @PathVariable String id,
            @Valid @RequestBody ChangeRoleRequest request) {
        return auth.changeRole(actor, id, request.role());
    }

    @PostMapping("/{id}/mentor-request/reject")
    public CurrentUser rejectMentorRequest(@AuthenticationPrincipal CurrentUser actor, @PathVariable String id) {
        return auth.rejectMentorRequest(actor, id);
    }
}
