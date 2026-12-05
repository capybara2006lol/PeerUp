package com.peerup.backend.catalog;

import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class CatalogService {
    private final CourseChapterRepository chapterRepository;
    private final CourseSectionRepository sectionRepository;

    public CatalogService(CourseChapterRepository chapterRepository, CourseSectionRepository sectionRepository) {
        this.chapterRepository = chapterRepository;
        this.sectionRepository = sectionRepository;
    }

    // Import only into an empty database; edits made later in PostgreSQL stay authoritative.
    @Bean
    ApplicationRunner seedCatalog(JsonMapper mapper) {
        return args -> {
            if (chapterRepository.count() != 0 || sectionRepository.count() != 0) return;
            List<CatalogChapter> initial;
            try (var input = new ClassPathResource("catalog.json").getInputStream()) {
                initial = mapper.readValue(input, new TypeReference<List<CatalogChapter>>() {});
            } catch (IOException error) {
                throw new IllegalStateException("Не удалось загрузить начальный каталог", error);
            }
            chapterRepository.saveAll(initial.stream().map(CourseChapterEntity::new).toList());
            sectionRepository.saveAll(initial.stream().flatMap(chapter -> chapter.sections().stream())
                .map(CourseSectionEntity::new).toList());
        };
    }

    public List<CatalogChapter> chapters() {
        var chapterRows = chapterRepository.findAll().stream()
            .sorted((a, b) -> Integer.compare(a.getId(), b.getId())).toList();
        var sectionsByChapter = sectionRepository.findAll().stream().map(this::toSection)
            .collect(Collectors.groupingBy(CatalogSection::chapterId));
        return chapterRows.stream().map(row -> new CatalogChapter(
            row.getId(), row.getTitle(), row.getSummary(), row.getGoal(),
            sectionsByChapter.getOrDefault(row.getId(), List.of()).stream()
                .sorted((a, b) -> compareSectionNumbers(a.number(), b.number())).toList()
        )).toList();
    }

    public CatalogChapter chapter(int id) {
        return chapters().stream().filter(item -> item.id() == id).findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Глава не найдена"));
    }

    public List<CatalogSection> sections(String query) {
        var chapters = chapters();
        var rows = chapters.stream().flatMap(chapter -> chapter.sections().stream()).toList();
        if (query == null || query.isBlank()) return rows;
        var term = query.strip().toLowerCase(Locale.ROOT);
        Map<Integer, CatalogChapter> chapterById = chapters.stream()
            .collect(Collectors.toMap(CatalogChapter::id, Function.identity()));
        return rows.stream().filter(section -> (
            section.number() + " " + section.title() + " " + section.summary() + " " +
            chapterById.get(section.chapterId()).title()
        ).toLowerCase(Locale.ROOT).contains(term)).toList();
    }

    public CatalogSection section(String number) {
        return sectionRepository.findById(number).map(this::toSection)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Раздел не найден"));
    }

    private CatalogSection toSection(CourseSectionEntity row) {
        return new CatalogSection(row.getNumber(), row.getTitle(), row.getSummary(),
            row.getChapterId(), row.getPage(), row.getContentBody());
    }

    private static int compareSectionNumbers(String first, String second) {
        var a = first.split("\\.");
        var b = second.split("\\.");
        int chapter = Integer.compare(Integer.parseInt(a[0]), Integer.parseInt(b[0]));
        return chapter != 0 ? chapter : Integer.compare(Integer.parseInt(a[1]), Integer.parseInt(b[1]));
    }
}
