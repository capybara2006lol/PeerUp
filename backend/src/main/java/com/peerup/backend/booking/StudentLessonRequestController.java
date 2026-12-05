package com.peerup.backend.booking;

import java.net.URI;
import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/lesson-requests")
public class StudentLessonRequestController {
    private final LessonRequestService requests;

    public StudentLessonRequestController(LessonRequestService requests) { this.requests = requests; }

    @GetMapping
    public List<LessonRequestResponse> mine(@AuthenticationPrincipal CurrentUser student) {
        return requests.forStudent(student.id());
    }

    @PostMapping
    public ResponseEntity<LessonRequestResponse> create(@AuthenticationPrincipal CurrentUser student,
            @Valid @RequestBody CreateLessonRequest request) {
        var result = requests.create(student.id(), request);
        return ResponseEntity.created(URI.create("/api/v1/lesson-requests/" + result.id())).body(result);
    }
}
