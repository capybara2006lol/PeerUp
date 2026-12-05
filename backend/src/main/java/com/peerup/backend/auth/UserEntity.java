package com.peerup.backend.auth;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "users")
public class UserEntity {
    @Id
    @Column(length = 36)
    private String id;

    @Column(nullable = false, unique = true, length = 320)
    private String email;

    @Column(name = "display_name", nullable = false, length = 80)
    private String displayName;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(name = "mentor_request_status", length = 20)
    private MentorRequestStatus mentorRequestStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "requested_role", length = 20)
    private Role requestedRole;

    @Column(length = 120)
    private String institution;

    @Column(length = 120)
    private String faculty;

    @Column(length = 160)
    private String program;

    @Column(name = "course_year")
    private Integer courseYear;

    @Column(name = "study_goal", length = 40)
    private String studyGoal;

    @Column(name = "professional_status", length = 40)
    private String professionalStatus;

    @Column(name = "experience_note", length = 500)
    private String experienceNote;

    @Column(name = "expertise_chapters", length = 80)
    private String expertiseChapters;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected UserEntity() {}

    public UserEntity(String email, String displayName, String passwordHash, Role role) {
        this.id = UUID.randomUUID().toString();
        this.email = email;
        this.displayName = displayName;
        this.passwordHash = passwordHash;
        this.role = role;
        this.active = true;
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public String getEmail() { return email; }
    public String getDisplayName() { return displayName; }
    @Column(name = "reset_hash", length = 64, unique = true)
    private String resetHash;
    @Column(name = "reset_expires_at")
    private Instant resetExpiresAt;
    public Instant getResetExpiresAt() { return resetExpiresAt; }
    public void issueReset(String hash, Instant expires) { resetHash = hash; resetExpiresAt = expires; }
    public void finishReset(String encoded) { passwordHash = encoded; issueReset(null, null); }

    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public MentorRequestStatus getMentorRequestStatus() { return mentorRequestStatus; }
    public Role getRequestedRole() { return requestedRole; }
    public String getInstitution() { return institution; }
    public String getFaculty() { return faculty; }
    public String getProgram() { return program; }
    public Integer getCourseYear() { return courseYear; }
    public String getStudyGoal() { return studyGoal; }
    public String getProfessionalStatus() { return professionalStatus; }
    public String getExperienceNote() { return experienceNote; }
    public List<Integer> getExpertiseChapters() {
        return expertiseChapters == null || expertiseChapters.isBlank() ? List.of()
            : Arrays.stream(expertiseChapters.split(",")).map(Integer::valueOf).toList();
    }
    public boolean isActive() { return active; }
    public Instant getCreatedAt() { return createdAt; }
    public void setRole(Role role) { this.role = role; }
    public void setMentorRequestStatus(MentorRequestStatus mentorRequestStatus) { this.mentorRequestStatus = mentorRequestStatus; }
    public void setRequestedRole(Role requestedRole) { this.requestedRole = requestedRole; }
    public void setInstitution(String institution) { this.institution = institution; }
    public void setFaculty(String faculty) { this.faculty = faculty; }
    public void setProgram(String program) { this.program = program; }
    public void setCourseYear(Integer courseYear) { this.courseYear = courseYear; }
    public void setStudyGoal(String studyGoal) { this.studyGoal = studyGoal; }
    public void setProfessionalStatus(String professionalStatus) { this.professionalStatus = professionalStatus; }
    public void setExperienceNote(String experienceNote) { this.experienceNote = experienceNote; }
    public void setExpertiseChapters(List<Integer> chapters) {
        this.expertiseChapters = chapters == null || chapters.isEmpty() ? null
            : chapters.stream().distinct().sorted().map(String::valueOf).collect(java.util.stream.Collectors.joining(","));
    }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
}
