package com.peerup.backend.schedule;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MentorSlotRepository extends JpaRepository<MentorSlotEntity, String> {
    List<MentorSlotEntity> findByMentorIdAndStartsAtAfterAndStatusNotOrderByStartsAtAsc(
        String mentorId, Instant after, MentorSlotStatus status);

    @Query("select s.mentorId from MentorSlotEntity s where s.id = :id")
    Optional<String> mentorIdOf(@Param("id") String id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from MentorSlotEntity s where s.id = :id")
    Optional<MentorSlotEntity> findForUpdate(@Param("id") String id);

    @Query("select count(s) > 0 from MentorSlotEntity s where s.mentorId = :mentorId " +
        "and s.status <> com.peerup.backend.schedule.MentorSlotStatus.CANCELLED " +
        "and s.startsAt < :endsAt and s.endsAt > :startsAt and (:excludeId is null or s.id <> :excludeId)")
    boolean hasOverlap(@Param("mentorId") String mentorId, @Param("startsAt") Instant startsAt,
        @Param("endsAt") Instant endsAt, @Param("excludeId") String excludeId);

    Optional<MentorSlotEntity> findByMentorIdAndStartsAtAndDurationMinutesAndStatus(
        String mentorId, Instant startsAt, int durationMinutes, MentorSlotStatus status);
}
