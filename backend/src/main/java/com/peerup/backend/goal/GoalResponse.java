package com.peerup.backend.goal;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record GoalResponse(String id, GoalType goalType, String subjectId, String title,
        LocalDate targetDate, Instant createdAt, Instant archivedAt,
        int completedCount, int totalCount, List<GoalTopicResponse> topics) {
}
