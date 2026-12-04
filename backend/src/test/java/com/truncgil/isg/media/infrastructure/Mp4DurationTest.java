package com.truncgil.isg.media.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import com.truncgil.isg.testsupport.TestMedia;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class Mp4DurationTest {

    @TempDir Path dir;

    @Test
    void readsTheLengthFromMoovAtTheEndRoundingUp() throws Exception {
        assertThat(Mp4Duration.seconds(write(TestMedia.mp4(12)))).hasValue(12);
        assertThat(Mp4Duration.seconds(write(TestMedia.mp4(31)))).hasValue(31);
    }

    @Test
    void unreadableFilesHaveNoLength() throws Exception {
        assertThat(Mp4Duration.seconds(write("not a video".getBytes()))).isEmpty();
        assertThat(Mp4Duration.seconds(write(new byte[0]))).isEmpty();
    }

    private Path write(byte[] content) throws Exception {
        Path file = Files.createTempFile(dir, "video", ".mp4");
        Files.write(file, content);
        return file;
    }
}
