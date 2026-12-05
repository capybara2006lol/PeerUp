package com.peerup.backend.schedule;

import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/** Automatic confirmation has no browser initiating a booking at the time the slot is assigned. */
record WaitlistBookingConfirmed() {}

@Component
class WaitlistBookingMetrics {
    @TransactionalEventListener
    public void confirmed(WaitlistBookingConfirmed event) {
        LoggerFactory.getLogger("peerup.analytics").info("booking_confirmed");
    }
}
