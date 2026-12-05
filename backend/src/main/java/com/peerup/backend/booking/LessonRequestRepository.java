package com.peerup.backend.booking;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LessonRequestRepository extends JpaRepository<LessonRequestEntity, String> {
    List<LessonRequestEntity> findByStudentIdOrderByCreatedAtDesc(String studentId);
    List<LessonRequestEntity> findByMentorIdOrderByCreatedAtDesc(String mentorId);
    boolean existsByStudentIdAndMentorIdAndCompletedAtIsNotNull(String studentId, String mentorId);

    @Query("select count(request) > 0 from LessonRequestEntity request where request.mentorId = :mentorId " +
        "and request.status = com.peerup.backend.booking.LessonRequestStatus.ACCEPTED " +
        "and request.completedAt is null and request.preferredAt > :earliestStart " +
        "and request.preferredAt < :endsAt")
    boolean mentorHasAcceptedOverlap(@Param("mentorId") String mentorId,
        @Param("earliestStart") java.time.Instant earliestStart, @Param("endsAt") java.time.Instant endsAt);

    @Query("select count(request) > 0 from LessonRequestEntity request where request.studentId = :studentId " +
        "and request.status = com.peerup.backend.booking.LessonRequestStatus.ACCEPTED " +
        "and request.completedAt is null and request.preferredAt > :earliestStart " +
        "and request.preferredAt < :endsAt")
    boolean studentHasAcceptedOverlap(@Param("studentId") String studentId,
        @Param("earliestStart") java.time.Instant earliestStart, @Param("endsAt") java.time.Instant endsAt);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select request from LessonRequestEntity request where request.id = :id")
    Optional<LessonRequestEntity> findForDecision(@Param("id") String id);
}
