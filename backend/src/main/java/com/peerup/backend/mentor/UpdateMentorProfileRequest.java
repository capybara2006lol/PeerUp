package com.peerup.backend.mentor;

import java.util.List;

public record UpdateMentorProfileRequest(String bio, List<MentorProfileItemInput> achievements,
        List<MentorProfileItemInput> certificates, List<Integer> expertiseChapters, String languages) {}
