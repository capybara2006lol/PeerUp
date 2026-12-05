package com.peerup.backend.goal;

import java.time.Instant;

public record GoalTopicResponse(String sectionNumber, String title, int chapterId, Instant completedAt) {
}
