package com.truncgil.isg.media.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import com.truncgil.isg.testsupport.TestMedia;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.imageio.ImageIO;
import org.apache.commons.imaging.Imaging;
import org.apache.commons.imaging.formats.jpeg.JpegImageMetadata;
import org.apache.commons.imaging.formats.tiff.TiffImageMetadata;
import org.apache.commons.imaging.formats.tiff.constants.TiffTagConstants;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class DefaultMediaProcessorTest {

    private final DefaultMediaProcessor processor = new DefaultMediaProcessor();

    @TempDir Path dir;

    @Test
    void removesGpsAndDeviceButKeepsOrientation() throws Exception {
        byte[] photo = TestMedia.phonePhoto(120, 80, 6);
        assertThat(exif(photo).getGpsInfo()).isNotNull();

        byte[] cleaned = processor.stripMetadata(photo, "image/jpeg");

        TiffImageMetadata exif = exif(cleaned);
        assertThat(exif.getGpsInfo()).isNull();
        assertThat(exif.findField(TiffTagConstants.TIFF_TAG_MAKE)).isNull();
        assertThat(exif.findField(TiffTagConstants.TIFF_TAG_ORIENTATION).getIntValue())
                .isEqualTo(6);
        assertThat(ImageIO.read(new ByteArrayInputStream(cleaned)).getWidth()).isEqualTo(120);
    }

    @Test
    void detectsTheRealTypeFromContent() throws Exception {
        Path jpeg = dir.resolve("photo.mp4");
        Files.write(jpeg, TestMedia.phonePhoto(10, 10, 1));
        Path video = dir.resolve("clip.jpg");
        Files.write(video, TestMedia.mp4(5));

        assertThat(processor.detectType(jpeg)).isEqualTo("image/jpeg");
        // MP4 and QuickTime share the ISO base media format; both count as video.
        assertThat(processor.detectType(video)).isIn("video/mp4", "video/quicktime");
    }

    @Test
    void thumbnailsFitIntoFourHundredPixels() throws Exception {
        byte[] thumbnail = processor.thumbnail(TestMedia.phonePhoto(1600, 900, 1));

        BufferedImage image = ImageIO.read(new ByteArrayInputStream(thumbnail));
        assertThat(image.getWidth()).isEqualTo(400);
        assertThat(image.getHeight()).isEqualTo(225);
    }

    private static TiffImageMetadata exif(byte[] jpeg) throws Exception {
        return ((JpegImageMetadata) Imaging.getMetadata(jpeg)).getExif();
    }
}
