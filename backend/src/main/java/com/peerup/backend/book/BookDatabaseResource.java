package com.peerup.backend.book;

import java.io.IOException;
import java.io.InputStream;

import org.springframework.core.io.AbstractResource;
import org.springframework.jdbc.core.JdbcTemplate;

/** Reads only requested PDF bytes, so browser range requests need not download the whole book. */
public class BookDatabaseResource extends AbstractResource {
    private static final int CHUNK_BYTES = 512 * 1024;
    private static final int FETCH_BYTES = 64 * 1024;

    private final JdbcTemplate jdbc;
    private final String table;
    private final String bookId;
    private final long size;

    public BookDatabaseResource(JdbcTemplate jdbc, String table, String bookId, long size) {
        this.jdbc = jdbc;
        this.table = table;
        this.bookId = bookId;
        this.size = size;
    }

    @Override
    public String getDescription() { return "Database PDF for book " + bookId; }

    @Override
    public long contentLength() { return size; }

    @Override
    public InputStream getInputStream() {
        return new InputStream() {
            private long position;
            private byte[] buffer = new byte[0];
            private int bufferPosition;

            @Override
            public int read() throws IOException {
                byte[] one = new byte[1];
                return read(one, 0, 1) < 0 ? -1 : one[0] & 0xff;
            }

            @Override
            public int read(byte[] target, int offset, int length) throws IOException {
                if (target == null) throw new NullPointerException();
                if (offset < 0 || length < 0 || offset > target.length - length) throw new IndexOutOfBoundsException();
                if (length == 0) return 0;
                if (position >= size) return -1;
                if (bufferPosition >= buffer.length) fetch();
                int count = Math.min(length, buffer.length - bufferPosition);
                System.arraycopy(buffer, bufferPosition, target, offset, count);
                bufferPosition += count;
                position += count;
                return count;
            }

            @Override
            public long skip(long count) {
                long skipped = Math.max(0, Math.min(count, size - position));
                position += skipped;
                buffer = new byte[0];
                bufferPosition = 0;
                return skipped;
            }

            private void fetch() throws IOException {
                int chunkPosition = (int) (position / CHUNK_BYTES);
                int chunkOffset = (int) (position % CHUNK_BYTES);
                int length = (int) Math.min(FETCH_BYTES, Math.min(size - position, CHUNK_BYTES - chunkOffset));
                buffer = jdbc.queryForObject(
                    "SELECT substring(data from ? for ?) FROM " + table + " WHERE book_id = ? AND position = ?",
                    byte[].class, chunkOffset + 1, length, bookId, chunkPosition);
                if (buffer == null || buffer.length != length) throw new IOException("PDF chunk is missing or incomplete");
                bufferPosition = 0;
            }
        };
    }
}
