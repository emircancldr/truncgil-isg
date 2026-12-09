package com.truncgil.isg.organization.infrastructure;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import com.truncgil.isg.organization.application.QrLabel;
import com.truncgil.isg.organization.application.QrLabelPrinter;
import com.truncgil.isg.shared.infrastructure.pdf.PdfKit;
import java.awt.Color;
import java.util.List;
import java.util.Map;
import org.openpdf.text.Element;
import org.openpdf.text.Font;
import org.openpdf.text.PageSize;
import org.openpdf.text.Paragraph;
import org.openpdf.text.pdf.ColumnText;
import org.openpdf.text.pdf.PdfContentByte;
import org.springframework.stereotype.Component;

/**
 * Prints labels on borderless 3 × 8 sticker sheets (70 × 37 mm, common A4 label paper). The QR
 * symbol is drawn as vector squares, so it stays sharp at any printer resolution; error
 * correction level M still reads with a scratched label.
 */
@Component
class OpenPdfQrLabelPrinter implements QrLabelPrinter {

    private static final int COLUMNS = 3;
    private static final int ROWS = 8;
    private static final float WIDTH = PageSize.A4.getWidth() / COLUMNS;
    private static final float HEIGHT = PageSize.A4.getHeight() / ROWS;
    private static final float PADDING = 9;
    private static final float QR_SIZE = HEIGHT - 2 * PADDING;
    private static final Map<EncodeHintType, Object> HINTS = Map.of(
            EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M,
            EncodeHintType.MARGIN, 0,
            EncodeHintType.CHARACTER_SET, "UTF-8");

    @Override
    public byte[] print(List<QrLabel> labels) {
        return PdfKit.a4(new PdfKit.Margins(0, 0, 0, 0), null, (document, writer) -> {
            PdfContentByte canvas = writer.getDirectContent();
            for (int i = 0; i < labels.size(); i++) {
                int slot = i % (COLUMNS * ROWS);
                if (i > 0 && slot == 0) {
                    document.newPage();
                }
                float x = (slot % COLUMNS) * WIDTH;
                float y = PageSize.A4.getHeight() - (slot / COLUMNS + 1) * HEIGHT;
                label(canvas, labels.get(i), x, y);
            }
        });
    }

    private static void label(PdfContentByte canvas, QrLabel label, float x, float y) {
        canvas.setColorStroke(PdfKit.LINE);
        canvas.setLineWidth(0.3f);
        canvas.rectangle(x, y, WIDTH, HEIGHT);
        canvas.stroke();
        symbol(canvas, label.payload(), x + PADDING, y + PADDING);
        ColumnText text = new ColumnText(canvas);
        float left = x + PADDING + QR_SIZE + 7;
        text.setSimpleColumn(left, y + PADDING, x + WIDTH - PADDING, y + HEIGHT - PADDING);
        text.addElement(paragraph(label.title(), PdfKit.bold(9), 2));
        if (label.subtitle() != null) {
            text.addElement(paragraph(label.subtitle(), PdfKit.muted(7), 3));
        }
        text.addElement(paragraph(label.code(), PdfKit.bold(8), 4));
        text.addElement(paragraph("Tehlike bildirmek için okutun", PdfKit.muted(6.5f), 2));
        text.go();
    }

    private static Paragraph paragraph(String text, Font font, float before) {
        Paragraph paragraph = new Paragraph(text, font);
        paragraph.setLeading(font.getSize() * 1.2f);
        paragraph.setSpacingBefore(before);
        paragraph.setAlignment(Element.ALIGN_LEFT);
        return paragraph;
    }

    /** Draws the QR symbol with its lower left corner at (x, y), one rectangle per dark run. */
    private static void symbol(PdfContentByte canvas, String payload, float x, float y) {
        BitMatrix matrix = encode(payload);
        int size = matrix.getWidth();
        float module = QR_SIZE / size;
        canvas.setColorFill(Color.BLACK);
        for (int row = 0; row < size; row++) {
            int col = 0;
            while (col < size) {
                if (!matrix.get(col, row)) {
                    col++;
                    continue;
                }
                int start = col;
                while (col < size && matrix.get(col, row)) {
                    col++;
                }
                canvas.rectangle(x + start * module, y + QR_SIZE - (row + 1) * module,
                        (col - start) * module, module);
            }
        }
        canvas.fill();
    }

    private static BitMatrix encode(String payload) {
        try {
            return new QRCodeWriter().encode(payload, BarcodeFormat.QR_CODE, 0, 0, HINTS);
        } catch (WriterException ex) {
            throw new IllegalArgumentException("The QR code could not be encoded.", ex);
        }
    }
}
