package com.truncgil.isg.media.infrastructure;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.OptionalInt;

/**
 * Reads the length of an MP4 or QuickTime file from its {@code moov/mvhd} box (ISO/IEC 14496-12)
 * without a media library. Phones often write the {@code moov} box at the end of the file, so
 * the boxes are walked by their sizes instead of reading only the beginning.
 */
final class Mp4Duration {

    private static final int HEADER = 8;

    private Mp4Duration() {
    }

    static OptionalInt seconds(Path file) {
        try (FileChannel channel = FileChannel.open(file, StandardOpenOption.READ)) {
            long[] moov = findBox(channel, 0, channel.size(), "moov");
            if (moov.length == 0) {
                return OptionalInt.empty();
            }
            long[] mvhd = findBox(channel, moov[0], moov[1], "mvhd");
            return mvhd.length == 0 ? OptionalInt.empty() : readMvhd(channel, mvhd[0]);
        } catch (IOException | RuntimeException ex) {
            return OptionalInt.empty();
        }
    }

    /** Returns {start of content, end of box} of the first box with the type, or an empty array. */
    private static long[] findBox(FileChannel channel, long from, long to, String type)
            throws IOException {
        long position = from;
        while (position + HEADER <= to) {
            ByteBuffer header = read(channel, position, 16);
            long size = Integer.toUnsignedLong(header.getInt(0));
            String boxType = new String(header.array(), 4, 4, StandardCharsets.US_ASCII);
            int headerLength = HEADER;
            if (size == 1) {
                size = header.getLong(8);
                headerLength = 16;
            } else if (size == 0) {
                size = to - position;
            }
            if (size < headerLength) {
                return new long[0];
            }
            if (boxType.equals(type)) {
                return new long[] {position + headerLength, position + size};
            }
            position += size;
        }
        return new long[0];
    }

    private static OptionalInt readMvhd(FileChannel channel, long start) throws IOException {
        ByteBuffer box = read(channel, start, 32);
        int version = box.get(0);
        long timescale;
        long duration;
        if (version == 1) {
            timescale = Integer.toUnsignedLong(box.getInt(20));
            duration = box.getLong(24);
        } else {
            timescale = Integer.toUnsignedLong(box.getInt(12));
            duration = Integer.toUnsignedLong(box.getInt(16));
        }
        if (timescale == 0) {
            return OptionalInt.empty();
        }
        return OptionalInt.of((int) Math.ceil((double) duration / timescale));
    }

    private static ByteBuffer read(FileChannel channel, long position, int length)
            throws IOException {
        ByteBuffer buffer = ByteBuffer.allocate(length);
        channel.read(buffer, position);
        return buffer;
    }
}
