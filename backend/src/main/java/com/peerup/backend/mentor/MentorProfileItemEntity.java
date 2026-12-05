package com.peerup.backend.mentor;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "mentor_profile_items")
public class MentorProfileItemEntity {
    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "mentor_id", nullable = false, length = 36)
    private String mentorId;

    @Column(name = "item_type", nullable = false, length = 20)
    private String itemType;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(length = 160)
    private String organization;

    @Column(name = "award_year")
    private Integer year;

    @Column(name = "proof_url", length = 500)
    private String url;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected MentorProfileItemEntity() {}

    public MentorProfileItemEntity(String mentorId, String itemType, String title, String organization,
            Integer year, String url, int sortOrder) {
        this.id = UUID.randomUUID().toString();
        this.mentorId = mentorId;
        this.itemType = itemType;
        this.title = title;
        this.organization = organization;
        this.year = year;
        this.url = url;
        this.sortOrder = sortOrder;
    }

    public String getItemType() { return itemType; }
    public String getTitle() { return title; }
    public String getOrganization() { return organization; }
    public Integer getYear() { return year; }
    public String getUrl() { return url; }
}
