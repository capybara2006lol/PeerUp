package com.peerup.backend.book;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReaderBookmarkRepository extends JpaRepository<ReaderBookmarkEntity, String> {
    List<ReaderBookmarkEntity> findByUserIdOrderByCreatedAtDesc(String userId);
    Optional<ReaderBookmarkEntity> findByUserIdAndBookIdAndPageNumber(String userId, String bookId, int pageNumber);
}
