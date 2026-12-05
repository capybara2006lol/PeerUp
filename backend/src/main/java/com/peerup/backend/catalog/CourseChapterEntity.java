package com.peerup.backend.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "course_chapters")
public class CourseChapterEntity {
    @Id
    private Integer id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 1000)
    private String summary;

    @Column(nullable = false, length = 1000)
    private String goal;

    protected CourseChapterEntity() {}

    public CourseChapterEntity(CatalogChapter chapter) {
        id = chapter.id();
        title = chapter.title();
        summary = chapter.summary();
        goal = chapter.goal();
    }

    public Integer getId() { return id; }
    public String getTitle() { return title; }
    public String getSummary() { return summary; }
    public String getGoal() { return goal; }
}
