package com.truncgil.isg.testsupport;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import javax.imageio.ImageIO;
import org.apache.commons.imaging.formats.jpeg.exif.ExifRewriter;
import org.apache.commons.imaging.formats.tiff.constants.TiffTagConstants;
import org.apache.commons.imaging.formats.tiff.write.TiffOutputSet;

/** Builds realistic test files: phone photos with GPS metadata and minimal MP4 videos. */
public final class TestMedia {

    private TestMedia() {
    }

    /** A JPEG like a phone writes it: camera make, GPS position and orientation in EXIF. */
    public static byte[] phonePhoto(int width, int height, int orientation) throws Exception {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setColor(Color.ORANGE);
        g.fillRect(0, 0, width, height);
        g.dispose();
        ByteArrayOutputStream plain = new ByteArrayOutputStream();
        ImageIO.write(image, "jpg", plain);
        TiffOutputSet exif = new TiffOutputSet();
        exif.getOrCreateRootDirectory().add(TiffTagConstants.TIFF_TAG_MAKE, "TestPhone");
        exif.getOrCreateRootDirectory()
                .add(TiffTagConstants.TIFF_TAG_ORIENTATION, (short) orientation);
        exif.setGpsInDegrees(29.0123, 41.0456);
        ByteArrayOutputStream withExif = new ByteArrayOutputStream();
        new ExifRewriter().updateExifMetadataLossless(plain.toByteArray(), withExif, exif);
        return withExif.toByteArray();
    }

    /**
     * The smallest MP4 the server accepts: an {@code ftyp} box, a {@code free} box and a
     * {@code moov} box holding {@code mvhd} with the given length, placed at the end like phones
     * write it.
     */
    public static byte[] mp4(int seconds) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(box("ftyp", concat("isom".getBytes(StandardCharsets.US_ASCII), new byte[4],
                "isomiso2mp41".getBytes(StandardCharsets.US_ASCII))));
        out.write(box("free", new byte[64]));
        ByteBuffer mvhd = ByteBuffer.allocate(100);
        mvhd.putInt(0);              // version 0, flags
        mvhd.putInt(0).putInt(0);    // creation and modification time
        mvhd.putInt(1000);           // timescale: milliseconds
        mvhd.putInt(seconds * 1000); // duration
        out.write(box("moov", box("mvhd", mvhd.array())));
        return out.toByteArray();
    }

    private static byte[] box(String type, byte[] content) {
        return ByteBuffer.allocate(8 + content.length)
                .putInt(8 + content.length)
                .put(type.getBytes(StandardCharsets.US_ASCII))
                .put(content)
                .array();
    }

    private static byte[] concat(byte[]... parts) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        for (byte[] part : parts) {
            out.write(part);
        }
        return out.toByteArray();
    }
}
