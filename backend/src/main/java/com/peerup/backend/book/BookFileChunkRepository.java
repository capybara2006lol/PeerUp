package com.peerup.backend.book;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BookFileChunkRepository extends JpaRepository<BookFileChunkEntity, String> {
    List<BookFileChunkEntity> findByBookIdOrderByPositionAsc(String bookId);
}
