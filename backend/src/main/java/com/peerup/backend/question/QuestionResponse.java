package com.peerup.backend.question;

import java.time.Instant;

public record QuestionResponse(
    String id,
    String studentId,
    String lesson,
    String section,
    String text,
    String answer,
    String answeredByUserId,
    String status,
    Instant createdAt,
    Instant answeredAt
) {
    public static QuestionResponse from(QuestionEntity question) {
        return new QuestionResponse(
            question.getId(), question.getStudentId(), question.getLesson(), question.getSection(),
            question.getText(), question.getAnswer(), question.getAnsweredByUserId(),
            question.getAnswer() == null ? "OPEN" : "ANSWERED",
            question.getCreatedAt(), question.getAnsweredAt()
        );
    }
}
