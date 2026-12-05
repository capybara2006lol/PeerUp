package com.peerup.backend.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "course_sections")
public class CourseSectionEntity {
    @Id
    @Column(length = 10)
    private String number;

    @Column(name = "chapter_id", nullable = false)
    private Integer chapterId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 1000)
    private String summary;

    @Column(nullable = false)
    private Integer page;

    @Column(name = "content_body", columnDefinition = "text")
    private String contentBody;

    protected CourseSectionEntity() {}

    public CourseSectionEntity(CatalogSection section) {
        number = section.number();
        chapterId = section.chapterId();
        title = section.title();
        summary = section.summary();
        page = section.page();
        contentBody = section.contentBody();
    }

    public String getNumber() { return number; }
    public Integer getChapterId() { return chapterId; }
    public String getTitle() { return title; }
    public String getSummary() { return summary; }
    public Integer getPage() { return page; }
    public String getContentBody() { return contentBody; }
}
