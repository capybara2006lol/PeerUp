package com.peerup.backend.question;

import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/mentor/questions")
public class MentorQuestionController {
    private final QuestionService questions;

    public MentorQuestionController(QuestionService questions) {
        this.questions = questions;
    }

    @GetMapping
    public List<QuestionResponse> open(@AuthenticationPrincipal CurrentUser mentor) {
        return questions.openForMentor(mentor.id());
    }

    @PostMapping("/{id}/answer")
    public QuestionResponse answer(@PathVariable String id, @Valid @RequestBody AnswerRequest request,
            @AuthenticationPrincipal CurrentUser answerer) {
        return questions.answer(id, request, answerer);
    }
}
