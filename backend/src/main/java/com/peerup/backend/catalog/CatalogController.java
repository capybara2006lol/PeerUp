package com.peerup.backend.catalog;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class CatalogController {
    private final CatalogService catalog;

    public CatalogController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/chapters")
    public List<CatalogChapter> chapters() {
        return catalog.chapters();
    }

    @GetMapping("/chapters/{id}")
    public CatalogChapter chapter(@PathVariable int id) {
        return catalog.chapter(id);
    }

    @GetMapping("/sections")
    public List<CatalogSection> sections(@RequestParam(required = false) String q) {
        return catalog.sections(q);
    }

    @GetMapping("/sections/{number}")
    public CatalogSection section(@PathVariable String number) {
        return catalog.section(number);
    }
}
