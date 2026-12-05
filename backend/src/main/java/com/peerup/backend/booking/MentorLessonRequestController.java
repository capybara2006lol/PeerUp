package com.peerup.backend.booking;

import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/mentor/lesson-requests")
public class MentorLessonRequestController {
    private final LessonRequestService requests;

    public MentorLessonRequestController(LessonRequestService requests) { this.requests = requests; }

    @GetMapping
    public List<LessonRequestResponse> mine(@AuthenticationPrincipal CurrentUser mentor) {
        return requests.forMentor(mentor.id());
    }

    @PostMapping("/{id}/accept")
    public LessonRequestResponse accept(@AuthenticationPrincipal CurrentUser mentor, @PathVariable String id) {
        return requests.decide(mentor.id(), id, LessonRequestStatus.ACCEPTED);
    }

    @PostMapping("/{id}/decline")
    public LessonRequestResponse decline(@AuthenticationPrincipal CurrentUser mentor, @PathVariable String id) {
        return requests.decide(mentor.id(), id, LessonRequestStatus.DECLINED);
    }

    @PostMapping("/{id}/complete")
    public LessonRequestResponse complete(@AuthenticationPrincipal CurrentUser mentor, @PathVariable String id) {
        return requests.complete(mentor.id(), id);
    }
}
