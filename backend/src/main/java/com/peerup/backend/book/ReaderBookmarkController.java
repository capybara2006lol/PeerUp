package com.peerup.backend.book;

import java.util.List;
import java.util.Map;
import com.peerup.backend.auth.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/bookmarks")
public class ReaderBookmarkController {
    private final ReaderBookmarkRepository bookmarks;
    private final BookRepository books;
    public ReaderBookmarkController(ReaderBookmarkRepository bookmarks, BookRepository books) {
        this.bookmarks = bookmarks; this.books = books;
    }
    @GetMapping
    public List<ReaderBookmarkEntity> list(@AuthenticationPrincipal CurrentUser user) {
        return bookmarks.findByUserIdOrderByCreatedAtDesc(user.id());
    }
    @PostMapping
    @Transactional
    public ReaderBookmarkEntity add(@AuthenticationPrincipal CurrentUser user, @RequestBody Map<String, Object> body) {
        Object bookValue = body.get("bookId");
        Object pageValue = body.get("pageNumber");
        if (!(bookValue instanceof String bookId) || !(pageValue instanceof Number pageNumber)
                || pageNumber.doubleValue() != pageNumber.intValue()
                || pageNumber.intValue() < 1 || pageNumber.intValue() > 10000)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Укажите книгу и страницу");
        if (!bookId.equals("statistics") && books.findById(bookId).filter(BookEntity::isPublished).isEmpty())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Книга не найдена");
        return bookmarks.findByUserIdAndBookIdAndPageNumber(user.id(), bookId, pageNumber.intValue())
            .orElseGet(() -> bookmarks.save(new ReaderBookmarkEntity(user.id(), bookId, pageNumber.intValue())));
    }
    @DeleteMapping("/{id}")
    @Transactional
    public void remove(@AuthenticationPrincipal CurrentUser user, @PathVariable String id) {
        var bookmark = bookmarks.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!bookmark.getUserId().equals(user.id())) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        bookmarks.delete(bookmark);
    }
}
