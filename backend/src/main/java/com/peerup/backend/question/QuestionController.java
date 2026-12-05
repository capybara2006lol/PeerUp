package com.peerup.backend.question;

import java.net.URI;
import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/questions")
public class QuestionController {
    private final QuestionService questions;

    public QuestionController(QuestionService questions) {
        this.questions = questions;
    }

    @PostMapping
    public ResponseEntity<QuestionResponse> create(@AuthenticationPrincipal CurrentUser user,
            @Valid @RequestBody CreateQuestionRequest request) {
        var response = questions.create(user.id(), request);
        return ResponseEntity.created(URI.create("/api/v1/questions/" + response.id())).body(response);
    }

    @GetMapping
    public List<QuestionResponse> byStudent(@AuthenticationPrincipal CurrentUser user) {
        return questions.byStudent(user.id());
    }

    @GetMapping("/{id}")
    public QuestionResponse byId(@AuthenticationPrincipal CurrentUser user, @PathVariable String id) {
        return questions.byIdForStudent(id, user.id());
    }
}
