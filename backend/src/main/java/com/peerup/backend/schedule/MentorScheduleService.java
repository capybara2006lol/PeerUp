package com.peerup.backend.schedule;

import java.net.URI;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.peerup.backend.auth.Role;
import com.peerup.backend.auth.UserEntity;
import com.peerup.backend.auth.UserRepository;
import com.peerup.backend.catalog.CatalogService;
import com.peerup.backend.booking.LessonRequestRepository;
import com.peerup.backend.notification.NotificationService;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MentorScheduleService {
    private final MentorSlotRepository slots;
    private final SlotBookingRepository bookings;
    private final SlotWaitlistRepository waitlist;
    private final UserRepository users;
    private final LessonRequestRepository oldRequests;
    private final CatalogService catalog;
    private final NotificationService notifications;
    private final ApplicationEventPublisher events;

    public MentorScheduleService(MentorSlotRepository slots, SlotBookingRepository bookings,
            SlotWaitlistRepository waitlist, UserRepository users, LessonRequestRepository oldRequests,
            CatalogService catalog,
            NotificationService notifications, ApplicationEventPublisher events) {
        this.slots = slots;
        this.bookings = bookings;
        this.waitlist = waitlist;
        this.users = users;
        this.oldRequests = oldRequests;
        this.catalog = catalog;
        this.notifications = notifications;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public List<MentorSlotResponse> publicSlots(String mentorId) {
        activeMentor(mentorId);
        return slots.findByMentorIdAndStartsAtAfterAndStatusNotOrderByStartsAtAsc(
            mentorId, Instant.now(), MentorSlotStatus.CANCELLED).stream()
            .map(MentorSlotResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<MentorSlotResponse> mySlots(String mentorId) {
        return slots.findByMentorIdAndStartsAtAfterAndStatusNotOrderByStartsAtAsc(
            mentorId, Instant.now().minus(30, ChronoUnit.DAYS), MentorSlotStatus.CANCELLED)
            .stream().map(MentorSlotResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<SlotBookingResponse> myMentorBookings(String mentorId) {
        return bookings.recentForMentor(mentorId, Instant.now().minus(30, ChronoUnit.DAYS))
            .stream().map(this::bookingResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<SlotBookingResponse> myStudentBookings(String studentId) {
        return bookings.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
            .map(this::bookingResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<SlotWaitlistResponse> myWaitlist(String studentId) {
        return waitlist.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
            .map(this::waitlistResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<SlotWaitlistResponse> mentorWaitlist(String mentorId) {
        return waitlist.findByMentorIdAndStatusAndDesiredStartsAtAfterOrderByDesiredStartsAtAscQueueNumberAsc(
            mentorId, SlotWaitlistStatus.WAITING, Instant.now()).stream()
            .map(this::waitlistResponse).toList();
    }

    @Transactional
    public MentorSlotResponse open(String mentorId, CreateSlotRequest input) {
        if (input == null) throw bad("Укажите дату и время");
        Instant startsAt = validStart(input.startsAt());
        int duration = validDuration(input.durationMinutes());
        lockMentor(mentorId);
        Instant endsAt = startsAt.plus(duration, ChronoUnit.MINUTES);
        if (mentorHasOverlap(mentorId, startsAt, endsAt, null)) {
            throw conflict("Это время пересекается с другим слотом");
        }
        var slot = slots.saveAndFlush(new MentorSlotEntity(mentorId, startsAt, duration));
        promoteFirst(slot);
        return MentorSlotResponse.from(slot);
    }

    @Transactional
    public MentorSlotResponse extend(String mentorId, String slotId, Integer newDuration) {
        int duration = validDuration(newDuration);
        lockMentor(mentorId);
        var slot = ownSlot(mentorId, slotId);
        if (slot.getStatus() == MentorSlotStatus.CANCELLED || !slot.getEndsAt().isAfter(Instant.now())) {
            throw conflict("Этот слот уже завершён или отменён");
        }
        if (duration <= slot.getDurationMinutes()) throw bad("Выберите большую длительность");
        Instant newEnd = slot.getStartsAt().plus(duration, ChronoUnit.MINUTES);
        if (mentorHasOverlap(mentorId, slot.getStartsAt(), newEnd, slotId)) {
            throw conflict("Продление пересекается со следующим слотом");
        }
        var currentBooking = bookings.findBySlotIdAndStatus(slotId, SlotBookingStatus.CONFIRMED);
        if (currentBooking.isPresent()) {
            String studentId = currentBooking.get().getStudentId();
            lockStudent(studentId);
            if (bookings.studentHasOtherOverlap(studentId, slotId, slot.getEndsAt(), newEnd)
                    || oldRequests.studentHasAcceptedOverlap(studentId,
                        slot.getEndsAt().minus(30, ChronoUnit.MINUTES), newEnd)) {
                throw conflict("У студента есть другой урок в это время");
            }
        }
        slot.extendTo(duration);
        slots.saveAndFlush(slot);
        if (slot.getStatus() == MentorSlotStatus.OPEN) promoteFirst(slot);
        bookings.findBySlotIdAndStatus(slotId, SlotBookingStatus.CONFIRMED).ifPresent(booking ->
            notifications.send(booking.getStudentId(), "SLOT_EXTENDED", "Время урока продлено",
                "Ментор продлил занятие до " + duration + " минут.", "/book-lesson"));
        return MentorSlotResponse.from(slot);
    }

    @Transactional
    public MentorSlotResponse close(String mentorId, String slotId) {
        lockMentor(mentorId);
        var slot = ownSlot(mentorId, slotId);
        if (slot.getStatus() == MentorSlotStatus.CANCELLED) throw conflict("Слот уже отменён");
        if (!slot.getStartsAt().isAfter(Instant.now())) throw conflict("Начавшийся слот нельзя отменить");
        if (slot.getStatus() == MentorSlotStatus.BOOKED) {
            var booking = bookings.findBySlotIdAndStatus(slotId, SlotBookingStatus.CONFIRMED)
                .orElseThrow(() -> conflict("Активная запись не найдена"));
            booking.cancel();
            bookings.saveAndFlush(booking);
            notifications.send(booking.getStudentId(), "SLOT_CANCELLED", "Урок отменён ментором",
                "Ментор отменил слот. Вы можете выбрать другое время.", "/book-lesson");
        }
        slot.setStatus(MentorSlotStatus.CANCELLED);
        slots.saveAndFlush(slot);
        return MentorSlotResponse.from(slot);
    }

    @Transactional
    public SlotBookingResponse book(String studentId, SlotBookingRequest input) {
        if (input == null || input.slotId() == null) throw bad("Выберите слот");
        String mentorId = slots.mentorIdOf(input.slotId()).orElseThrow(() -> notFound("Слот не найден"));
        lockMentor(mentorId);
        lockStudent(studentId);
        var slot = slots.findForUpdate(input.slotId()).orElseThrow(() -> notFound("Слот не найден"));
        if (slot.getStatus() != MentorSlotStatus.OPEN || !slot.getStartsAt().isAfter(Instant.now())) {
            throw conflict("Слот уже занят или время прошло");
        }
        String section = validSection(input.sectionNumber());
        String note = validNote(input.note());
        if (studentHasOverlap(studentId, slot.getStartsAt(), slot.getEndsAt())) {
            throw conflict("У вас уже есть урок в это время");
        }
        var booking = bookings.saveAndFlush(new SlotBookingEntity(slot.getId(), studentId, section, note));
        slot.setStatus(MentorSlotStatus.BOOKED);
        slots.saveAndFlush(slot);
        notifications.send(mentorId, "SLOT_BOOKED", "Студент записался на урок",
            users.findById(studentId).orElseThrow().getDisplayName() + " выбрал ваш слот.", "/mentor/lessons");
        return bookingResponse(booking);
    }

    @Transactional
    public SlotWaitlistResponse joinWaitlist(String studentId, WaitlistRequest input) {
        if (input == null || input.mentorId() == null) throw bad("Выберите ментора");
        Instant startsAt = validStart(input.startsAt());
        int duration = validDuration(input.durationMinutes());
        lockMentor(input.mentorId());
        lockStudent(studentId);
        String section = validSection(input.sectionNumber());
        String note = validNote(input.note());
        if (slots.findByMentorIdAndStartsAtAndDurationMinutesAndStatus(
                input.mentorId(), startsAt, duration, MentorSlotStatus.OPEN).isPresent()) {
            throw conflict("Свободный слот уже есть — запишитесь напрямую");
        }
        if (studentHasOverlap(studentId, startsAt, startsAt.plus(duration, ChronoUnit.MINUTES))) {
            throw conflict("У вас уже есть урок в это время");
        }
        if (waitlist.existsByMentorIdAndStudentIdAndDesiredStartsAtAndDurationMinutesAndStatus(
                input.mentorId(), studentId, startsAt, duration, SlotWaitlistStatus.WAITING)) {
            throw conflict("Вы уже в очереди на это время");
        }
        long number = waitlist.maxQueueNumber(input.mentorId()) + 1;
        var entry = waitlist.saveAndFlush(new SlotWaitlistEntity(
            input.mentorId(), studentId, startsAt, duration, section, note, number));
        notifications.send(input.mentorId(), "WAITLIST_JOINED", "Студент ждёт свободное время",
            users.findById(studentId).orElseThrow().getDisplayName() + " ждёт слот на " + duration + " минут.",
            "/mentor/lessons");
        return waitlistResponse(entry);
    }

    @Transactional
    public SlotWaitlistResponse leaveWaitlist(String studentId, String id) {
        String mentorId = waitlist.mentorIdOf(id).orElseThrow(() -> notFound("Очередь не найдена"));
        lockMentor(mentorId);
        var entry = waitlist.findById(id).orElseThrow(() -> notFound("Очередь не найдена"));
        if (!entry.getStudentId().equals(studentId)) throw notFound("Очередь не найдена");
        if (entry.getStatus() != SlotWaitlistStatus.WAITING) throw conflict("Ожидание уже завершено");
        entry.cancel();
        return waitlistResponse(waitlist.saveAndFlush(entry));
    }

    @Transactional
    public SlotBookingResponse cancelBooking(String studentId, String id) {
        String mentorId = bookings.mentorIdOf(id).orElseThrow(() -> notFound("Запись не найдена"));
        lockMentor(mentorId);
        lockStudent(studentId);
        var booking = bookings.findById(id).orElseThrow(() -> notFound("Запись не найдена"));
        if (!booking.getStudentId().equals(studentId)) throw notFound("Запись не найдена");
        var slot = slots.findForUpdate(booking.getSlotId()).orElseThrow();
        if (booking.getStatus() != SlotBookingStatus.CONFIRMED || !slot.getStartsAt().isAfter(Instant.now())) {
            throw conflict("Этот урок уже нельзя отменить");
        }
        booking.cancel();
        bookings.saveAndFlush(booking);
        slot.setStatus(MentorSlotStatus.OPEN);
        slots.saveAndFlush(slot);
        notifications.send(mentorId, "BOOKING_CANCELLED", "Студент отменил урок",
            "Слот освободился. Если есть очередь, место получит первый студент.", "/mentor/lessons");
        promoteFirst(slot);
        return bookingResponse(booking);
    }

    @Transactional
    public SlotBookingResponse setZoomLink(String mentorId, String bookingId, ZoomLinkRequest input) {
        lockMentor(mentorId);
        var booking = ownBooking(mentorId, bookingId);
        if (booking.getStatus() != SlotBookingStatus.CONFIRMED) throw conflict("Запись не активна");
        String url = validZoomUrl(input == null ? null : input.url());
        booking.setZoomUrl(url);
        bookings.saveAndFlush(booking);
        notifications.send(booking.getStudentId(), "ZOOM_LINK", "Ссылка на Zoom-урок",
            "Ментор добавил ссылку на занятие.", "/book-lesson");
        return bookingResponse(booking);
    }

    @Transactional
    public SlotBookingResponse completeBooking(String mentorId, String bookingId) {
        lockMentor(mentorId);
        var booking = ownBooking(mentorId, bookingId);
        var slot = slots.findById(booking.getSlotId()).orElseThrow();
        if (booking.getStatus() != SlotBookingStatus.CONFIRMED || slot.getEndsAt().isAfter(Instant.now())) {
            throw conflict("Урок ещё не закончился или уже завершён");
        }
        booking.complete();
        bookings.saveAndFlush(booking);
        notifications.send(booking.getStudentId(), "LESSON_COMPLETED", "Урок проведён",
            "Можно оставить отзыв о менторе.", "/mentors/" + mentorId);
        return bookingResponse(booking);
    }

    private void promoteFirst(MentorSlotEntity slot) {
        if (slot.getStatus() != MentorSlotStatus.OPEN || !slot.getStartsAt().isAfter(Instant.now())) return;
        var waiting = waitlist.findByMentorIdAndDesiredStartsAtAndDurationMinutesAndStatusOrderByQueueNumberAsc(
            slot.getMentorId(), slot.getStartsAt(), slot.getDurationMinutes(), SlotWaitlistStatus.WAITING);
        for (var entry : waiting) {
            var student = users.findForScheduling(entry.getStudentId()).orElse(null);
            if (student == null || !student.isActive() || student.getRole() != Role.STUDENT ||
                    studentHasOverlap(entry.getStudentId(), slot.getStartsAt(), slot.getEndsAt())) {
                entry.cancel();
                waitlist.saveAndFlush(entry);
                notifications.send(entry.getStudentId(), "WAITLIST_CONFLICT", "Ожидание завершено",
                    "Записать вас на это время не удалось. Проверьте свои уроки.", "/book-lesson");
                continue;
            }
            var booking = bookings.saveAndFlush(new SlotBookingEntity(
                slot.getId(), entry.getStudentId(), entry.getSectionNumber(), entry.getNote()));
            slot.setStatus(MentorSlotStatus.BOOKED);
            slots.saveAndFlush(slot);
            entry.assign(booking.getId());
            events.publishEvent(new WaitlistBookingConfirmed());
            waitlist.saveAndFlush(entry);
            notifications.send(entry.getStudentId(), "WAITLIST_ASSIGNED", "Для вас освободилось место",
                "Вы автоматически записаны на урок. Проверьте детали занятия.", "/book-lesson");
            notifications.send(slot.getMentorId(), "SLOT_BOOKED", "Студент записан из очереди",
                student.getDisplayName() + " получил освободившийся слот.", "/mentor/lessons");
            break;
        }
    }

    private SlotBookingEntity ownBooking(String mentorId, String bookingId) {
        var booking = bookings.findById(bookingId).orElseThrow(() -> notFound("Запись не найдена"));
        var slot = slots.findById(booking.getSlotId()).orElseThrow();
        if (!slot.getMentorId().equals(mentorId)) throw notFound("Запись не найдена");
        return booking;
    }

    private boolean mentorHasOverlap(String mentorId, Instant startsAt, Instant endsAt, String excludeId) {
        return slots.hasOverlap(mentorId, startsAt, endsAt, excludeId)
            || oldRequests.mentorHasAcceptedOverlap(mentorId, startsAt.minus(30, ChronoUnit.MINUTES), endsAt);
    }

    private boolean studentHasOverlap(String studentId, Instant startsAt, Instant endsAt) {
        return bookings.studentHasOverlap(studentId, startsAt, endsAt)
            || oldRequests.studentHasAcceptedOverlap(studentId, startsAt.minus(30, ChronoUnit.MINUTES), endsAt);
    }

    private MentorSlotEntity ownSlot(String mentorId, String slotId) {
        var slot = slots.findForUpdate(slotId).orElseThrow(() -> notFound("Слот не найден"));
        if (!slot.getMentorId().equals(mentorId)) throw notFound("Слот не найден");
        return slot;
    }

    private UserEntity activeMentor(String id) {
        return users.findById(id).filter(u -> u.isActive() && u.getRole() == Role.MENTOR)
            .orElseThrow(() -> notFound("Ментор не найден"));
    }

    private void lockMentor(String mentorId) {
        var mentor = users.findForScheduling(mentorId).orElseThrow(() -> notFound("Ментор не найден"));
        if (!mentor.isActive() || mentor.getRole() != Role.MENTOR) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }

    private void lockStudent(String studentId) {
        var student = users.findForScheduling(studentId).orElseThrow(() -> notFound("Студент не найден"));
        if (!student.isActive() || student.getRole() != Role.STUDENT) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }

    private SlotBookingResponse bookingResponse(SlotBookingEntity booking) {
        var slot = slots.findById(booking.getSlotId()).orElseThrow();
        var mentor = users.findById(slot.getMentorId()).orElseThrow();
        var student = users.findById(booking.getStudentId()).orElseThrow();
        return new SlotBookingResponse(booking.getId(), slot.getId(), mentor.getId(), mentor.getDisplayName(),
            student.getId(), student.getDisplayName(), booking.getSectionNumber(), booking.getNote(),
            slot.getStartsAt(), slot.getEndsAt(), slot.getDurationMinutes(), booking.getStatus(),
            booking.getZoomUrl(), booking.getCreatedAt(), booking.getCompletedAt());
    }

    private SlotWaitlistResponse waitlistResponse(SlotWaitlistEntity entry) {
        String mentorName = users.findById(entry.getMentorId()).map(UserEntity::getDisplayName).orElse("Ментор");
        String studentName = users.findById(entry.getStudentId()).map(UserEntity::getDisplayName).orElse("Студент");
        Long position = entry.getStatus() == SlotWaitlistStatus.WAITING &&
            entry.getDesiredStartsAt().isAfter(Instant.now())
            ? waitlist.countByMentorIdAndDesiredStartsAtAndDurationMinutesAndStatusAndQueueNumberLessThan(
                entry.getMentorId(), entry.getDesiredStartsAt(), entry.getDurationMinutes(),
                SlotWaitlistStatus.WAITING, entry.getQueueNumber()) + 1 : null;
        return new SlotWaitlistResponse(entry.getId(), entry.getMentorId(), mentorName, entry.getStudentId(), studentName,
            entry.getDesiredStartsAt(), entry.getDurationMinutes(), entry.getSectionNumber(), entry.getNote(),
            entry.getStatus(), position, entry.getAssignedBookingId(), entry.getCreatedAt());
    }

    private Instant validStart(Instant startsAt) {
        if (startsAt == null || !startsAt.isAfter(Instant.now()) ||
                !startsAt.equals(startsAt.truncatedTo(ChronoUnit.MINUTES))) {
            throw bad("Выберите будущее время с точностью до минуты");
        }
        return startsAt;
    }

    private int validDuration(Integer minutes) {
        int duration = minutes == null ? 30 : minutes;
        if (duration != 30 && duration != 45 && duration != 60) throw bad("Выберите 30, 45 или 60 минут");
        return duration;
    }

    private String validSection(String sectionNumber) {
        if (sectionNumber == null || sectionNumber.isBlank()) throw bad("Выберите тему");
        catalog.section(sectionNumber);
        return sectionNumber;
    }

    private String validNote(String note) {
        String cleaned = note == null ? "" : note.strip();
        if (cleaned.length() > 2000) throw bad("Описание слишком длинное");
        return cleaned;
    }

    private String validZoomUrl(String url) {
        if (url == null || url.isBlank() || url.length() > 500) throw bad("Укажите ссылку Zoom");
        try {
            var address = URI.create(url.strip());
            String host = address.getHost();
            if (!"https".equalsIgnoreCase(address.getScheme()) || host == null ||
                    !(host.equalsIgnoreCase("zoom.us") || host.toLowerCase().endsWith(".zoom.us"))) {
                throw new IllegalArgumentException();
            }
            return address.toString();
        } catch (IllegalArgumentException error) {
            throw bad("Нужна HTTPS-ссылка Zoom");
        }
    }

    private ResponseStatusException bad(String message) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
    private ResponseStatusException conflict(String message) { return new ResponseStatusException(HttpStatus.CONFLICT, message); }
    private ResponseStatusException notFound(String message) { return new ResponseStatusException(HttpStatus.NOT_FOUND, message); }
}
