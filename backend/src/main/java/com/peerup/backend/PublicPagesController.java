package com.peerup.backend;

import com.peerup.backend.book.BookService;
import com.peerup.backend.mentor.MentorProfileService;
import com.peerup.backend.mentor.MentorScoreService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.HtmlUtils;

/** Guest HTML for records that can change between frontend builds. */
@RestController
@RequestMapping(value="/public-pages", produces=MediaType.TEXT_HTML_VALUE)
public class PublicPagesController {
    private final BookService books;
    private final MentorProfileService mentors;
    private final MentorScoreService scores;

    public PublicPagesController(BookService books, MentorProfileService mentors, MentorScoreService scores) {
        this.books = books;
        this.mentors = mentors;
        this.scores = scores;
    }

    private static String escape(String value) {
        return HtmlUtils.htmlEscape(value == null ? "" : value, "UTF-8");
    }

    private static String page(String path, String title, String description, String content) {
        String canonical = "https://peerup.uz" + path;
        return """
            <!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
            <title>%1$s — PeerUp</title><meta name="description" content="%2$s"><link rel="canonical" href="%3$s">
            <meta property="og:type" content="website"><meta property="og:title" content="%1$s — PeerUp"><meta property="og:description" content="%2$s">
            <meta property="og:url" content="%3$s"><meta property="og:image" content="https://peerup.uz/assets/hero-statistics.webp">
            <link rel="icon" href="/assets/peerup-mark.png"><link rel="stylesheet" href="/peerup-entry.css"></head><body>
            <div id="root"><main class="page"><a href="/">PeerUp</a><h1>%1$s</h1><p>%2$s</p>%4$s</main></div>
            <script src="/peerup-config.js"></script><script type="module" src="/peerup-entry.js"></script></body></html>
            """.formatted(escape(title), escape(description), escape(canonical), content);
    }

    @GetMapping("/mentors")
    public String leaderboard() {
        var entries = new StringBuilder("<ul>");
        for (var mentor : scores.leaderboard()) {
            entries.append("<li><a href=\"/mentors/").append(escape(mentor.id())).append("\">")
                .append(escape(mentor.displayName())).append("</a> · ").append(mentor.points()).append(" баллов</li>");
        }
        return page("/mentors", "Рейтинг менторов", "За первый ответ на вопрос ментор получает 10 баллов.", entries.append("</ul>").toString());
    }

    @GetMapping("/mentors/{id}")
    public String mentor(@PathVariable String id) {
        var mentor = mentors.get(id, null);
        String booking = "MENTOR".equals(mentor.role()) ? "<a href=\"/book-lesson/"+escape(id)+"\">Выбрать время Zoom-урока</a>" : "";
        return page("/mentors/"+id, mentor.displayName()+" · Ментор PeerUp",
            mentor.bio().isBlank() ? "Профиль наставника по статистике" : mentor.bio(),
            "<p>"+escape(mentor.languages())+"</p><p>Баллы за ответы: "+mentor.points()+"</p>"+booking);
    }

    @GetMapping("/book/{id}/read")
    public String reader(@PathVariable String id) {
        var book = books.publishedBook(id);
        return page("/book/"+id+"/read", book.title(), book.authors(),
            "<a href=\"/book/"+escape(id)+"\">О книге</a>");
    }

    @GetMapping("/book/{id}")
    public String book(@PathVariable String id) {
        var book = books.publishedBook(id);
        return page("/book/"+id, book.title(), book.description(), "<p>"+escape(book.authors())+
            "</p><a href=\"/book/"+escape(id)+"/read\">Читать книгу</a>");
    }
}
