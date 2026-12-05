package com.peerup.backend.mentor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "mentor_profiles")
public class MentorProfileEntity {
    @Id
    @Column(name = "mentor_id", length = 36)
    private String mentorId;

    @Column(nullable = false, length = 2000)
    private String bio;

    @Column(length = 160)
    private String languages;
    public String getLanguages() { return languages; }
    public void setLanguages(String languages) { this.languages = languages; }

    protected MentorProfileEntity() {}

    public MentorProfileEntity(String mentorId, String bio) {
        this.mentorId = mentorId;
        this.bio = bio;
    }

    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
}
