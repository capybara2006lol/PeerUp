package com.peerup.backend.mentor;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MentorReviewRepository extends JpaRepository<MentorReviewEntity, String> {
    List<MentorReviewEntity> findByMentorIdOrderByCreatedAtDesc(String mentorId);
    Optional<MentorReviewEntity> findByMentorIdAndStudentId(String mentorId, String studentId);
    long countByMentorId(String mentorId);

    @Query("select avg(review.rating) from MentorReviewEntity review where review.mentorId = :mentorId")
    Double averageByMentorId(@Param("mentorId") String mentorId);
}
