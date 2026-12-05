package com.peerup.backend.book;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "book_files")
public class BookFileEntity {
    @Id
    @Column(name = "book_id", length = 36)
    private String bookId;

    @Column(name = "pdf_sha256", length = 64)
    private String pdfSha256;

    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(name = "cover_data", columnDefinition = "bytea")
    private byte[] coverData;

    protected BookFileEntity() {}

    public BookFileEntity(String bookId, String pdfSha256, byte[] coverData) {
        this.bookId = bookId;
        this.pdfSha256 = pdfSha256;
        this.coverData = coverData;
    }

    public String getBookId() { return bookId; }
    public String getPdfSha256() { return pdfSha256; }
    public byte[] getCoverData() { return coverData; }
}
