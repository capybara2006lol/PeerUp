package com.peerup.backend.mentor;

import com.peerup.backend.auth.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MentorProfileController {
    private final MentorProfileService profiles;

    public MentorProfileController(MentorProfileService profiles) {
        this.profiles = profiles;
    }

    @GetMapping("/api/v1/mentors/{id}")
    public MentorProfileResponse get(@PathVariable String id, @AuthenticationPrincipal CurrentUser viewer) {
        return profiles.get(id, viewer);
    }

    @PatchMapping("/api/v1/mentor/profile")
    public MentorProfileResponse update(@AuthenticationPrincipal CurrentUser actor,
            @RequestBody UpdateMentorProfileRequest request) {
        return profiles.update(actor, request);
    }

    @PutMapping("/api/v1/mentors/{id}/review")
    public MentorProfileResponse review(@PathVariable String id, @AuthenticationPrincipal CurrentUser actor,
            @RequestBody SaveMentorReviewRequest request) {
        return profiles.review(id, actor, request);
    }
}
