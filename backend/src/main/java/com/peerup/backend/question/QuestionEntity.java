package com.peerup.backend.question;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "questions")
public class QuestionEntity {
    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "student_id", nullable = false, length = 36)
    private String studentId;

    @Column(name = "lesson_id", length = 50)
    private String lesson;

    @Column(name = "section_number", length = 10)
    private String section;

    @Column(name = "question_text", nullable = false, length = 4000)
    private String text;

    @Column(name = "answer_text", length = 8000)
    private String answer;

    @Column(name = "answered_by_user_id", length = 36)
    private String answeredByUserId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "answered_at")
    private Instant answeredAt;

    protected QuestionEntity() {
    }

    public QuestionEntity(String studentId, String lesson, String section, String text) {
        this.id = UUID.randomUUID().toString();
        this.studentId = studentId;
        this.lesson = lesson;
        this.section = section;
        this.text = text;
        this.createdAt = Instant.now();
    }

    public void answer(String text, String answererId) {
        this.answer = text;
        this.answeredByUserId = answererId;
        this.answeredAt = Instant.now();
    }

    public String getId() { return id; }
    public String getStudentId() { return studentId; }
    public String getLesson() { return lesson; }
    public String getSection() { return section; }
    public String getText() { return text; }
    public String getAnswer() { return answer; }
    public String getAnsweredByUserId() { return answeredByUserId; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getAnsweredAt() { return answeredAt; }
}
