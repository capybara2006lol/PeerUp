package com.peerup.backend.assistant;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AssistantRateLimiterTests {
    @Test
    void limitsEachIdentityIndependently() {
        var limiter = new AssistantRateLimiter(2);
        limiter.check("ip:127.0.0.1");
        limiter.check("ip:127.0.0.1");
        limiter.check("user:other");
        assertThatThrownBy(() -> limiter.check("ip:127.0.0.1"))
            .isInstanceOfSatisfying(ResponseStatusException.class,
                error -> assertThat(error.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS));
    }
}
