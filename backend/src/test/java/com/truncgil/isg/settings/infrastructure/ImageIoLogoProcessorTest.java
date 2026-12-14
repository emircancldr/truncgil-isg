package com.truncgil.isg.settings.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class ImageIoLogoProcessorTest {

    private final ImageIoLogoProcessor processor = new ImageIoLogoProcessor();

    @Test
    void largePicturesAreScaledAndKeepTheirShape() throws IOException {
        BufferedImage logo = read(processor.toPng(picture(1800, 600, "jpg")));
        assertThat(logo.getWidth()).isEqualTo(600);
        assertThat(logo.getHeight()).isEqualTo(200);
    }

    @Test
    void smallPicturesKeepTheirSizeAndTransparency() throws IOException {
        BufferedImage logo = read(processor.toPng(picture(120, 40, "png")));
        assertThat(logo.getWidth()).isEqualTo(120);
        assertThat(logo.getRGB(0, 0) >>> 24).isZero();
    }

    @ParameterizedTest
    @ValueSource(strings = {"gif", "bmp"})
    void otherFormatsAreRefused(String format) throws IOException {
        byte[] file = picture(10, 10, format);
        refused(file);
    }

    @Test
    void brokenAndHugePicturesAreRefused() throws IOException {
        refused("<svg onload='alert(1)'/>".getBytes(StandardCharsets.UTF_8));
        refused(new byte[0]);
        byte[] png = picture(300, 300, "png");
        refused(Arrays.copyOf(png, 40));
        refused(picture(6001, 2, "png"));
    }

    private void refused(byte[] file) {
        assertThatThrownBy(() -> processor.toPng(file))
                .isInstanceOfSatisfying(BusinessRuleException.class,
                        ex -> assertThat(ex.getCode()).isEqualTo("INVALID_LOGO"));
    }

    private static BufferedImage read(byte[] png) throws IOException {
        return ImageIO.read(new ByteArrayInputStream(png));
    }

    private static byte[] picture(int width, int height, String format) throws IOException {
        int type = "png".equals(format) ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        assertThat(ImageIO.write(new BufferedImage(width, height, type), format, out)).isTrue();
        return out.toByteArray();
    }
}
