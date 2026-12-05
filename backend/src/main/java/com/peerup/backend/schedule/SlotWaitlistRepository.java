package com.peerup.backend.schedule;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface SlotWaitlistRepository extends JpaRepository<SlotWaitlistEntity, String> {
    List<SlotWaitlistEntity> findByStudentIdOrderByCreatedAtDesc(String studentId);
    List<SlotWaitlistEntity> findByMentorIdAndStatusAndDesiredStartsAtAfterOrderByDesiredStartsAtAscQueueNumberAsc(
        String mentorId, SlotWaitlistStatus status, Instant after);
    List<SlotWaitlistEntity> findByMentorIdAndDesiredStartsAtAndDurationMinutesAndStatusOrderByQueueNumberAsc(
        String mentorId, Instant startsAt, int durationMinutes, SlotWaitlistStatus status);
    boolean existsByMentorIdAndStudentIdAndDesiredStartsAtAndDurationMinutesAndStatus(
        String mentorId, String studentId, Instant startsAt, int durationMinutes, SlotWaitlistStatus status);
    long countByMentorIdAndDesiredStartsAtAndDurationMinutesAndStatusAndQueueNumberLessThan(
        String mentorId, Instant startsAt, int durationMinutes, SlotWaitlistStatus status, long queueNumber);

    @Query("select coalesce(max(w.queueNumber), 0) from SlotWaitlistEntity w where w.mentorId = :mentorId")
    long maxQueueNumber(@Param("mentorId") String mentorId);

    @Query("select w.mentorId from SlotWaitlistEntity w where w.id = :id")
    Optional<String> mentorIdOf(@Param("id") String id);
}
