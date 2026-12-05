package com.peerup.backend.question;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QuestionRepository extends JpaRepository<QuestionEntity, String> {
    List<QuestionEntity> findByStudentIdOrderByCreatedAtDesc(String studentId);
    List<QuestionEntity> findByAnswerIsNullAndStudentIdNotOrderByCreatedAtAsc(String studentId);
    boolean existsByStudentIdAndAnsweredByUserIdAndAnswerIsNotNull(String studentId, String answeredByUserId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select question from QuestionEntity question where question.id = :id")
    Optional<QuestionEntity> findForAnswer(@Param("id") String id);
}
