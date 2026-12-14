package com.truncgil.isg.settings.infrastructure;

import com.truncgil.isg.settings.application.LogoProcessor;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.MemoryCacheImageInputStream;
import net.coobird.thumbnailator.Thumbnails;
import org.springframework.stereotype.Component;

/**
 * Reads the logo with the JDK and scales it with Thumbnailator. The format comes from the
 * content, not the file name, and the size is checked before the pixels are unpacked: a small
 * file can claim a picture that fills the memory.
 */
@Component
class ImageIoLogoProcessor implements LogoProcessor {

    static final int MAX_SIZE = 600;
    private static final int MAX_UPLOAD_SIZE = 6000;
    private static final Set<String> FORMATS = Set.of("png", "jpeg");

    @Override
    public byte[] toPng(byte[] upload) {
        try (ImageInputStream in =
                        new MemoryCacheImageInputStream(new ByteArrayInputStream(upload));
                ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            ImageIO.write(scaled(read(in)), "png", out);
            return out.toByteArray();
        } catch (IOException | IllegalArgumentException | IndexOutOfBoundsException ex) {
            throw invalid();
        }
    }

    private static BufferedImage read(ImageInputStream in) throws IOException {
        Iterator<ImageReader> readers = ImageIO.getImageReaders(in);
        if (!readers.hasNext()) {
            throw invalid();
        }
        ImageReader reader = readers.next();
        try {
            reader.setInput(in, true, true);
            if (!FORMATS.contains(reader.getFormatName().toLowerCase(Locale.ROOT))
                    || reader.getWidth(0) > MAX_UPLOAD_SIZE
                    || reader.getHeight(0) > MAX_UPLOAD_SIZE) {
                throw invalid();
            }
            return reader.read(0);
        } finally {
            reader.dispose();
        }
    }

    private static BufferedImage scaled(BufferedImage image) throws IOException {
        if (image.getWidth() <= MAX_SIZE && image.getHeight() <= MAX_SIZE) {
            return image;
        }
        return Thumbnails.of(image).size(MAX_SIZE, MAX_SIZE).asBufferedImage();
    }

    private static BusinessRuleException invalid() {
        return new BusinessRuleException("INVALID_LOGO", "The logo must be a PNG or JPEG picture "
                + "of at most " + MAX_UPLOAD_SIZE + " by " + MAX_UPLOAD_SIZE + " pixels.");
    }
}
