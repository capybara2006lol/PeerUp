package com.peerup.backend.book;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BookRepository extends JpaRepository<BookEntity, String> {
    List<BookEntity> findAllByPublishedTrueOrderByCreatedAtDesc();
    List<BookEntity> findAllByOrderByCreatedAtDesc();
}
