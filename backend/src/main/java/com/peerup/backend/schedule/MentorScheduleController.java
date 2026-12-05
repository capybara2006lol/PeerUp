package com.peerup.backend.schedule;

import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MentorScheduleController {
    private final MentorScheduleService schedule;
    public MentorScheduleController(MentorScheduleService schedule) { this.schedule = schedule; }

    @GetMapping("/api/v1/mentors/{id}/slots")
    public List<MentorSlotResponse> publicSlots(@PathVariable String id) { return schedule.publicSlots(id); }

    @GetMapping("/api/v1/mentor/slots")
    public List<MentorSlotResponse> mySlots(@AuthenticationPrincipal CurrentUser mentor) {
        return schedule.mySlots(mentor.id());
    }

    @PostMapping("/api/v1/mentor/slots")
    public MentorSlotResponse open(@AuthenticationPrincipal CurrentUser mentor, @RequestBody CreateSlotRequest input) {
        return schedule.open(mentor.id(), input);
    }

    @PatchMapping("/api/v1/mentor/slots/{id}/duration")
    public MentorSlotResponse extend(@AuthenticationPrincipal CurrentUser mentor, @PathVariable String id,
            @RequestBody CreateSlotRequest input) {
        return schedule.extend(mentor.id(), id, input.durationMinutes());
    }

    @DeleteMapping("/api/v1/mentor/slots/{id}")
    public MentorSlotResponse close(@AuthenticationPrincipal CurrentUser mentor, @PathVariable String id) {
        return schedule.close(mentor.id(), id);
    }

    @GetMapping("/api/v1/mentor/slot-bookings")
    public List<SlotBookingResponse> myBookings(@AuthenticationPrincipal CurrentUser mentor) {
        return schedule.myMentorBookings(mentor.id());
    }

    @GetMapping("/api/v1/mentor/slot-waitlist")
    public List<SlotWaitlistResponse> myWaitlist(@AuthenticationPrincipal CurrentUser mentor) {
        return schedule.mentorWaitlist(mentor.id());
    }

    @PatchMapping("/api/v1/mentor/slot-bookings/{id}/zoom-link")
    public SlotBookingResponse zoomLink(@AuthenticationPrincipal CurrentUser mentor, @PathVariable String id,
            @RequestBody ZoomLinkRequest input) {
        return schedule.setZoomLink(mentor.id(), id, input);
    }

    @PostMapping("/api/v1/mentor/slot-bookings/{id}/complete")
    public SlotBookingResponse complete(@AuthenticationPrincipal CurrentUser mentor, @PathVariable String id) {
        return schedule.completeBooking(mentor.id(), id);
    }
}
