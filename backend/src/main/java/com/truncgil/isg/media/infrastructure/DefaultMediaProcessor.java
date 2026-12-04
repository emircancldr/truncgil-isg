package com.truncgil.isg.media.infrastructure;

import com.truncgil.isg.media.application.MediaProcessor;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.OptionalInt;
import javax.imageio.ImageIO;
import net.coobird.thumbnailator.Thumbnails;
import org.apache.commons.imaging.Imaging;
import org.apache.commons.imaging.ImagingException;
import org.apache.commons.imaging.common.ImageMetadata;
import org.apache.commons.imaging.formats.jpeg.JpegImageMetadata;
import org.apache.commons.imaging.formats.jpeg.exif.ExifRewriter;
import org.apache.commons.imaging.formats.jpeg.iptc.JpegIptcRewriter;
import org.apache.commons.imaging.formats.jpeg.xmp.JpegXmpRewriter;
import org.apache.commons.imaging.formats.tiff.TiffField;
import org.apache.commons.imaging.formats.tiff.constants.TiffTagConstants;
import org.apache.commons.imaging.formats.tiff.write.TiffOutputSet;
import org.apache.tika.Tika;
import org.springframework.stereotype.Component;

/**
 * Type detection with Apache Tika, metadata removal with Commons Imaging and thumbnails with
 * Thumbnailator. JPEG metadata is removed without re-encoding; PNG files are re-encoded, which is
 * lossless for PNG and drops every text and EXIF chunk.
 */
@Component
class DefaultMediaProcessor implements MediaProcessor {

    private static final int THUMBNAIL_SIZE = 400;
    private static final double THUMBNAIL_QUALITY = 0.8;

    private final Tika tika = new Tika();

    /** Content only: the file name is ignored, so a renamed file cannot pass as another type. */
    @Override
    public String detectType(Path file) {
        try (InputStream in = Files.newInputStream(file)) {
            return tika.detect(in);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    @Override
    public byte[] stripMetadata(byte[] image, String mimeType) {
        try {
            return switch (mimeType) {
                case "image/jpeg" -> stripJpeg(image);
                case "image/png" -> reencodePng(image);
                default -> image;
            };
        } catch (IOException ex) {
            throw unreadable();
        }
    }

    @Override
    public OptionalInt videoDurationSeconds(Path file) {
        return Mp4Duration.seconds(file);
    }

    @Override
    public byte[] thumbnail(byte[] image) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Thumbnails.of(new ByteArrayInputStream(image))
                    .size(THUMBNAIL_SIZE, THUMBNAIL_SIZE)
                    .outputFormat("jpg")
                    .outputQuality(THUMBNAIL_QUALITY)
                    .toOutputStream(out);
            return out.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    /** Keeps only the orientation tag of EXIF, then drops XMP and IPTC blocks. */
    private static byte[] stripJpeg(byte[] image) throws IOException {
        Integer orientation = orientation(image);
        byte[] result;
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            if (orientation == null) {
                new ExifRewriter().removeExifMetadata(image, out);
            } else {
                TiffOutputSet onlyOrientation = new TiffOutputSet();
                onlyOrientation.getOrCreateRootDirectory()
                        .add(TiffTagConstants.TIFF_TAG_ORIENTATION, orientation.shortValue());
                new ExifRewriter().updateExifMetadataLossless(image, out, onlyOrientation);
            }
            result = out.toByteArray();
        }
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            new JpegXmpRewriter().removeXmpXml(result, out);
            result = out.toByteArray();
        }
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            new JpegIptcRewriter().removeIptc(result, out);
            return out.toByteArray();
        }
    }

    private static Integer orientation(byte[] image) throws IOException {
        ImageMetadata metadata;
        try {
            metadata = Imaging.getMetadata(image);
        } catch (ImagingException ex) {
            return null;
        }
        if (!(metadata instanceof JpegImageMetadata jpeg) || jpeg.getExif() == null) {
            return null;
        }
        TiffField field = jpeg.getExif().findField(TiffTagConstants.TIFF_TAG_ORIENTATION);
        return field == null ? null : field.getIntValue();
    }

    private static byte[] reencodePng(byte[] image) throws IOException {
        BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(image));
        if (decoded == null) {
            throw unreadable();
        }
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            ImageIO.write(decoded, "png", out);
            return out.toByteArray();
        }
    }

    private static BusinessRuleException unreadable() {
        return new BusinessRuleException("UNREADABLE_IMAGE", "The image could not be read.");
    }
}
