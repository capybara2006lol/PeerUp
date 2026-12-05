package com.peerup.backend.schedule;

import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class StudentScheduleController {
    private final MentorScheduleService schedule;
    public StudentScheduleController(MentorScheduleService schedule) { this.schedule = schedule; }

    @GetMapping("/api/v1/slot-bookings")
    public List<SlotBookingResponse> myBookings(@AuthenticationPrincipal CurrentUser student) {
        return schedule.myStudentBookings(student.id());
    }

    @PostMapping("/api/v1/slot-bookings")
    public SlotBookingResponse book(@AuthenticationPrincipal CurrentUser student, @RequestBody SlotBookingRequest input) {
        return schedule.book(student.id(), input);
    }

    @PostMapping("/api/v1/slot-bookings/{id}/cancel")
    public SlotBookingResponse cancel(@AuthenticationPrincipal CurrentUser student, @PathVariable String id) {
        return schedule.cancelBooking(student.id(), id);
    }

    @GetMapping("/api/v1/slot-waitlist")
    public List<SlotWaitlistResponse> myWaitlist(@AuthenticationPrincipal CurrentUser student) {
        return schedule.myWaitlist(student.id());
    }

    @PostMapping("/api/v1/slot-waitlist")
    public SlotWaitlistResponse join(@AuthenticationPrincipal CurrentUser student, @RequestBody WaitlistRequest input) {
        return schedule.joinWaitlist(student.id(), input);
    }

    @PostMapping("/api/v1/slot-waitlist/{id}/cancel")
    public SlotWaitlistResponse leave(@AuthenticationPrincipal CurrentUser student, @PathVariable String id) {
        return schedule.leaveWaitlist(student.id(), id);
    }
}
