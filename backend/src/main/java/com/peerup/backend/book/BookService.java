package com.peerup.backend.book;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BookService {
    private static final long MAX_PDF_BYTES = 50L * 1024 * 1024;
    private static final long MAX_COVER_BYTES = 3L * 1024 * 1024;
    private static final int PDF_CHUNK_BYTES = 512 * 1024;
    private final BookRepository books;
    private final BookFileRepository files;
    private final BookFileChunkRepository chunks;
    private final JdbcTemplate jdbc;
    private final String chunkTable;
    private final Path directory;

    public BookService(BookRepository books, BookFileRepository files, BookFileChunkRepository chunks,
            JdbcTemplate jdbc, @Value("${app.books.directory}") String directory,
            @Value("${spring.jpa.properties.hibernate.default_schema:}") String schema) {
        this.books = books;
        this.files = files;
        this.chunks = chunks;
        this.jdbc = jdbc;
        this.chunkTable = schema.isBlank() ? "book_file_chunks" : schema + ".book_file_chunks";
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public List<BookResponse> publishedBooks() {
        return books.findAllByPublishedTrueOrderByCreatedAtDesc().stream().map(BookResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<BookResponse> allBooks() {
        return books.findAllByOrderByCreatedAtDesc().stream().map(BookResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public BookResponse publishedBook(String id) {
        return BookResponse.from(findPublished(id));
    }

    @Transactional
    public BookResponse upload(String title, String authors, String description, String subject,
            MultipartFile pdf, MultipartFile cover, String uploaderId) {
        title = clean(title, 2, 200, "Название");
        authors = clean(authors, 2, 250, "Авторы");
        description = clean(description, 10, 2000, "Описание");
        subject = clean(subject, 2, 120, "Предмет");
        validateFile(pdf, MAX_PDF_BYTES, "PDF");
        if (!hasMagic(pdf, new byte[] {'%', 'P', 'D', 'F', '-'})) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Нужен файл PDF");
        }
        String coverExtension = null;
        if (cover != null && !cover.isEmpty()) {
            validateFile(cover, MAX_COVER_BYTES, "Обложка");
            if (hasMagic(cover, new byte[] {(byte) 0x89, 'P', 'N', 'G'})) coverExtension = ".png";
            else if (hasMagic(cover, new byte[] {(byte) 0xff, (byte) 0xd8, (byte) 0xff})) coverExtension = ".jpg";
            else throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Обложка должна быть PNG или JPEG");
        }

        String fileId = UUID.randomUUID().toString();
        String pdfName = fileId + ".pdf";
        String coverName = coverExtension == null ? null : fileId + coverExtension;
        try {
            byte[] pdfData = pdf.getBytes();
            byte[] coverData = coverName == null ? null : cover.getBytes();
            var book = new BookEntity(title, authors, description, subject, pdfName, coverName,
                pdfData.length, uploaderId);
            books.saveAndFlush(book);
            files.saveAndFlush(new BookFileEntity(book.getId(), sha256(pdfData), coverData));
            for (int start = 0, position = 0; start < pdfData.length; start += PDF_CHUNK_BYTES, position++) {
                chunks.save(new BookFileChunkEntity(book.getId(), position,
                    Arrays.copyOfRange(pdfData, start, Math.min(pdfData.length, start + PDF_CHUNK_BYTES))));
            }
            chunks.flush();
            return BookResponse.from(book);
        } catch (IOException error) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Не удалось сохранить книгу", error);
        }
    }

    @Transactional
    public BookResponse setPublished(String id, boolean published) {
        var book = books.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Книга не найдена"));
        book.setPublished(published);
        return BookResponse.from(books.save(book));
    }

    @Transactional(readOnly = true)
    public Resource pdf(String id) {
        var book = findPublished(id);
        if (files.existsById(id)) return new BookDatabaseResource(jdbc, chunkTable, id, book.getPdfSize());
        var file = directory.resolve(book.getPdfStorageName());
        if (!Files.isRegularFile(file)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "PDF не найден");
        return new FileSystemResource(file);
    }

    @Transactional(readOnly = true)
    public BookFile cover(String id) {
        var name = findPublished(id).getCoverStorageName();
        if (name == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Обложка не найдена");
        var stored = files.findById(id);
        if (stored.isPresent() && stored.get().getCoverData() != null) {
            return new BookFile(new ByteArrayResource(stored.get().getCoverData()),
                name.endsWith(".png") ? "image/png" : "image/jpeg");
        }
        var file = directory.resolve(name);
        if (!Files.isRegularFile(file)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Обложка не найдена");
        return new BookFile(new FileSystemResource(file), name.endsWith(".png") ? "image/png" : "image/jpeg");
    }

    private BookEntity findPublished(String id) {
        var book = books.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Книга не найдена"));
        if (!book.isPublished()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Книга не найдена");
        return book;
    }

    private static String clean(String value, int minimum, int maximum, String label) {
        String cleaned = value == null ? "" : value.strip();
        if (cleaned.length() < minimum || cleaned.length() > maximum) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + ": от " + minimum + " до " + maximum + " символов");
        }
        return cleaned;
    }

    private static void validateFile(MultipartFile file, long maxBytes, String label) {
        if (file == null || file.isEmpty() || file.getSize() > maxBytes) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " отсутствует или слишком большой");
        }
    }

    private static boolean hasMagic(MultipartFile file, byte[] magic) {
        try (InputStream input = file.getInputStream()) {
            byte[] header = input.readNBytes(magic.length);
            return java.util.Arrays.equals(header, magic);
        } catch (IOException error) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Не удалось прочитать файл", error);
        }
    }

    private static String sha256(byte[] data) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException("SHA-256 is unavailable", impossible);
        }
    }

    public record BookFile(Resource resource, String contentType) {}
}
