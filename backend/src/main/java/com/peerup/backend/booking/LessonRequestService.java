package com.peerup.backend.booking;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.peerup.backend.auth.Role;
import com.peerup.backend.auth.UserRepository;
import com.peerup.backend.catalog.CatalogService;
import com.peerup.backend.notification.NotificationService;
import com.peerup.backend.schedule.MentorSlotRepository;
import com.peerup.backend.schedule.SlotBookingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LessonRequestService {
    private final LessonRequestRepository requests;
    private final UserRepository users;
    private final CatalogService catalog;
    private final NotificationService notifications;
    private final MentorSlotRepository slots;
    private final SlotBookingRepository bookings;

    public LessonRequestService(LessonRequestRepository requests, UserRepository users, CatalogService catalog,
            NotificationService notifications, MentorSlotRepository slots, SlotBookingRepository bookings) {
        this.requests = requests;
        this.users = users;
        this.catalog = catalog;
        this.notifications = notifications;
        this.slots = slots;
        this.bookings = bookings;
    }

    @Transactional
    public LessonRequestResponse create(String studentId, CreateLessonRequest request) {
        var mentor = users.findById(request.mentorId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ментор не найден"));
        if (!mentor.isActive() || (mentor.getRole() != Role.MENTOR && mentor.getRole() != Role.TEACHER)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Этот ментор недоступен");
        }
        catalog.section(request.sectionNumber());
        if (!request.preferredAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Выберите время в будущем");
        }
        String note = request.note() == null ? null : request.note().strip();
        var created = requests.save(new LessonRequestEntity(studentId, mentor.getId(),
            request.sectionNumber(), request.preferredAt(), note));
        var student = users.findById(studentId).orElseThrow();
        notifications.send(mentor.getId(), "LESSON_REQUEST", "Новая заявка на урок",
            student.getDisplayName() + " хочет разобрать тему " + request.sectionNumber() + ".", "/mentor/lessons");
        return response(created);
    }

    @Transactional(readOnly = true)
    public List<LessonRequestResponse> forStudent(String studentId) {
        return requests.findByStudentIdOrderByCreatedAtDesc(studentId).stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public List<LessonRequestResponse> forMentor(String mentorId) {
        return requests.findByMentorIdOrderByCreatedAtDesc(mentorId).stream().map(this::response).toList();
    }

    @Transactional
    public LessonRequestResponse decide(String mentorId, String id, LessonRequestStatus decision) {
        users.findForScheduling(mentorId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var request = requests.findForDecision(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!request.getMentorId().equals(mentorId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (request.getStatus() != LessonRequestStatus.REQUESTED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Заявка уже рассмотрена");
        }
        if (decision == LessonRequestStatus.ACCEPTED) {
            users.findForScheduling(request.getStudentId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
            Instant startsAt = request.getPreferredAt();
            Instant endsAt = startsAt.plus(30, ChronoUnit.MINUTES);
            if (!startsAt.isAfter(Instant.now()) || slots.hasOverlap(mentorId, startsAt, endsAt, null)
                    || requests.mentorHasAcceptedOverlap(mentorId,
                        startsAt.minus(30, ChronoUnit.MINUTES), endsAt)
                    || bookings.studentHasOverlap(request.getStudentId(), startsAt, endsAt)
                    || requests.studentHasAcceptedOverlap(request.getStudentId(),
                        startsAt.minus(30, ChronoUnit.MINUTES), endsAt)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Это время уже занято или прошло");
            }
        }
        request.setStatus(decision);
        var updated = requests.save(request);
        var mentor = users.findById(mentorId).orElseThrow();
        notifications.send(request.getStudentId(), "LESSON_DECISION",
            decision == LessonRequestStatus.ACCEPTED ? "Ментор согласился" : "Ментор отклонил заявку",
            mentor.getDisplayName() + (decision == LessonRequestStatus.ACCEPTED ? " согласился обсудить" : " отклонил заявку по")
                + " тему " + request.getSectionNumber() + ".", "/book-lesson");
        return response(updated);
    }

    @Transactional
    public LessonRequestResponse complete(String mentorId, String id) {
        var request = requests.findForDecision(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!request.getMentorId().equals(mentorId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (request.getStatus() != LessonRequestStatus.ACCEPTED || request.getCompletedAt() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Урок не ожидает завершения");
        }
        if (request.getPreferredAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Урок ещё не начался");
        }
        request.markCompleted();
        var updated = requests.save(request);
        notifications.send(request.getStudentId(), "LESSON_COMPLETED", "Урок проведён",
            "Можно оставить отзыв о менторе.", "/mentors/" + mentorId);
        return response(updated);
    }

    private LessonRequestResponse response(LessonRequestEntity request) {
        var student = users.findById(request.getStudentId()).orElseThrow();
        var mentor = users.findById(request.getMentorId()).orElseThrow();
        return new LessonRequestResponse(request.getId(), student.getId(), student.getDisplayName(),
            mentor.getId(), mentor.getDisplayName(), request.getSectionNumber(),
            request.getPreferredAt(), request.getNote(), request.getStatus(), request.getCreatedAt(),
            request.getCompletedAt());
    }
}
