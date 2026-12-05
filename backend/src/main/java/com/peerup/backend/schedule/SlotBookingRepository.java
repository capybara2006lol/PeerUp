package com.peerup.backend.schedule;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SlotBookingRepository extends JpaRepository<SlotBookingEntity, String> {
    List<SlotBookingEntity> findByStudentIdOrderByCreatedAtDesc(String studentId);
    Optional<SlotBookingEntity> findBySlotIdAndStatus(String slotId, SlotBookingStatus status);

    @Query("select s.mentorId from SlotBookingEntity b, MentorSlotEntity s " +
        "where b.slotId = s.id and b.id = :bookingId")
    Optional<String> mentorIdOf(@Param("bookingId") String bookingId);

    @Query("select b from SlotBookingEntity b, MentorSlotEntity s " +
        "where b.slotId = s.id and s.mentorId = :mentorId and s.startsAt >= :cutoff " +
        "order by s.startsAt asc, b.createdAt desc")
    List<SlotBookingEntity> recentForMentor(@Param("mentorId") String mentorId, @Param("cutoff") Instant cutoff);

    @Query("select count(b) > 0 from SlotBookingEntity b, MentorSlotEntity s " +
        "where b.slotId = s.id and b.studentId = :studentId " +
        "and b.status = com.peerup.backend.schedule.SlotBookingStatus.CONFIRMED " +
        "and s.startsAt < :endsAt and s.endsAt > :startsAt")
    boolean studentHasOverlap(@Param("studentId") String studentId, @Param("startsAt") Instant startsAt,
        @Param("endsAt") Instant endsAt);

    @Query("select count(b) > 0 from SlotBookingEntity b, MentorSlotEntity s " +
        "where b.slotId = s.id and b.studentId = :studentId and b.slotId <> :excludeSlotId " +
        "and b.status = com.peerup.backend.schedule.SlotBookingStatus.CONFIRMED " +
        "and s.startsAt < :endsAt and s.endsAt > :startsAt")
    boolean studentHasOtherOverlap(@Param("studentId") String studentId, @Param("excludeSlotId") String excludeSlotId,
        @Param("startsAt") Instant startsAt, @Param("endsAt") Instant endsAt);

    @Query("select count(b) > 0 from SlotBookingEntity b, MentorSlotEntity s " +
        "where b.slotId = s.id and b.studentId = :studentId and s.mentorId = :mentorId " +
        "and b.status = com.peerup.backend.schedule.SlotBookingStatus.COMPLETED")
    boolean studentCompletedWithMentor(@Param("studentId") String studentId, @Param("mentorId") String mentorId);
}
