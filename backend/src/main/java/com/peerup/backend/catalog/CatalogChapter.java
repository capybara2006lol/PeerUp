package com.peerup.backend.catalog;

import java.util.List;

public record CatalogChapter(int id, String title, String summary, String goal, List<CatalogSection> sections) {
}
