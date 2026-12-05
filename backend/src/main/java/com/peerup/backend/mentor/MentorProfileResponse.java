package com.peerup.backend.mentor;

import java.time.Instant;
import java.util.List;

public record MentorProfileResponse(String id, String displayName, String role, String languages, String bio,
        List<MentorProfileItemInput> achievements, List<MentorProfileItemInput> certificates,
        long points, long answersCount, Double averageRating, long reviewCount,
        List<Review> reviews, boolean canReview, Review myReview, List<Integer> expertiseChapters) {
    public record Review(String studentId, String studentName, int rating, String text, Instant createdAt) {}
}
