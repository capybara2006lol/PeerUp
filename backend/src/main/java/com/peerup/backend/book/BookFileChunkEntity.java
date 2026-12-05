package com.peerup.backend.book;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "book_file_chunks")
public class BookFileChunkEntity {
    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "book_id", nullable = false, length = 36)
    private String bookId;

    @Column(nullable = false)
    private int position;

    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(nullable = false, columnDefinition = "bytea")
    private byte[] data;

    protected BookFileChunkEntity() {}

    public BookFileChunkEntity(String bookId, int position, byte[] data) {
        this.id = UUID.randomUUID().toString();
        this.bookId = bookId;
        this.position = position;
        this.data = data;
    }

    public int getPosition() { return position; }
    public byte[] getData() { return data; }
}
