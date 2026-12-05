package com.peerup.backend.auth;

import java.util.List;

public record CurrentUser(String id, String email, String displayName, Role role,
        MentorRequestStatus mentorRequestStatus, Role requestedRole, String institution,
        String faculty, String program, Integer courseYear, String studyGoal,
        String professionalStatus, String experienceNote, List<Integer> expertiseChapters) {
    public static CurrentUser from(UserEntity user) {
        return new CurrentUser(user.getId(), user.getEmail(), user.getDisplayName(), user.getRole(),
            user.getMentorRequestStatus(), user.getRequestedRole(), user.getInstitution(),
            user.getFaculty(), user.getProgram(), user.getCourseYear(), user.getStudyGoal(),
            user.getProfessionalStatus(), user.getExperienceNote(), user.getExpertiseChapters());
    }
}
