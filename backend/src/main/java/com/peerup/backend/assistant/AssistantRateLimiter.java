package com.peerup.backend.assistant;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
class AssistantRateLimiter {
    private record Window(long minute, int count) {}
    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final int limit;

    AssistantRateLimiter(@Value("${peerup.ai.requests-per-minute:12}") int limit) {
        this.limit = Math.max(1, limit);
    }

    void check(String identity) {
        long minute = System.currentTimeMillis() / 60000;
        Window current = windows.compute(identity, (key, old) ->
            old == null || old.minute() != minute ? new Window(minute, 1) : new Window(minute, old.count() + 1));
        if (current.count() > limit) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
            "Слишком много сообщений. Попробуйте через минуту.");
        if (windows.size() > 10000) windows.entrySet().removeIf(entry -> entry.getValue().minute() < minute - 1);
    }
}
