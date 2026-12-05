package com.peerup.backend.mentor;

import java.util.List;
import com.peerup.backend.auth.Role;

public record MentorScore(String id, String displayName, Role role, long answersCount, long points,
        Double averageRating, long reviewCount, List<Integer> expertiseChapters) {}
