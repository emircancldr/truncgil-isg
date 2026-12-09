package com.truncgil.isg.shared.infrastructure.pdf;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.function.BiConsumer;
import org.librepdf.openpdf.fonts.Liberation;
import org.openpdf.text.Document;
import org.openpdf.text.DocumentException;
import org.openpdf.text.Element;
import org.openpdf.text.Font;
import org.openpdf.text.HeaderFooter;
import org.openpdf.text.PageSize;
import org.openpdf.text.Paragraph;
import org.openpdf.text.Phrase;
import org.openpdf.text.Rectangle;
import org.openpdf.text.pdf.BaseFont;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;
import org.openpdf.text.pdf.PdfWriter;

/**
 * Building blocks of the printed forms: A4 documents with the embedded Liberation Sans font, so
 * Turkish letters (ş, ğ, ı, İ) print on every viewer, plus label and value cells.
 */
public final class PdfKit {

    public static final Color LINE = new Color(0xC8, 0xCD, 0xD3);
    public static final Color SHADE = new Color(0xF1, 0xF3, 0xF5);
    public static final Color MUTED = new Color(0x5F, 0x67, 0x70);

    private static final BaseFont REGULAR = baseFont(Liberation.SANS);
    private static final BaseFont BOLD = baseFont(Liberation.SANS_BOLD);

    private PdfKit() {
    }

    public static Font regular(float size) {
        return new Font(REGULAR, size);
    }

    public static Font bold(float size) {
        return new Font(BOLD, size);
    }

    public static Font muted(float size) {
        return new Font(REGULAR, size, Font.NORMAL, MUTED);
    }

    /**
     * Writes an A4 document; {@code body} adds the content. A footer with the page number is
     * added when {@code footer} is not null.
     */
    public static byte[] a4(Margins margins, String footer,
            BiConsumer<Document, PdfWriter> body) {
        Document document = new Document(PageSize.A4, margins.left(), margins.right(),
                margins.top(), margins.bottom());
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            PdfWriter writer = PdfWriter.getInstance(document, out);
            if (footer != null) {
                HeaderFooter pageFooter = new HeaderFooter(
                        new Phrase(footer + "   ·   Sayfa ", muted(8)), true);
                pageFooter.setAlignment(Element.ALIGN_CENTER);
                pageFooter.setBorder(Rectangle.NO_BORDER);
                document.setFooter(pageFooter);
            }
            document.open();
            body.accept(document, writer);
            document.close();
            return out.toByteArray();
        } catch (DocumentException ex) {
            throw new IllegalStateException("The PDF could not be written.", ex);
        }
    }

    /** Page margins in points (1 mm is about 2.83 points). */
    public record Margins(float left, float right, float top, float bottom) {
    }

    public static Paragraph heading(String text) {
        Paragraph heading = new Paragraph(text, bold(11));
        heading.setSpacingBefore(12);
        heading.setSpacingAfter(5);
        return heading;
    }

    /** A table filling the page width with relative column widths. */
    public static PdfPTable table(float... widths) {
        PdfPTable table = new PdfPTable(widths);
        table.setWidthPercentage(100);
        return table;
    }

    public static PdfPCell label(String text) {
        PdfPCell cell = cell(text, bold(8.5f), 1);
        cell.setBackgroundColor(SHADE);
        return cell;
    }

    public static PdfPCell value(String text) {
        return value(text, 1);
    }

    public static PdfPCell value(String text, int colspan) {
        return cell(text == null || text.isBlank() ? "–" : text, regular(9), colspan);
    }

    public static PdfPCell cell(String text, Font font, int colspan) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setColspan(colspan);
        cell.setPadding(4);
        cell.setPaddingBottom(5);
        cell.setBorderColor(LINE);
        return cell;
    }

    private static BaseFont baseFont(Liberation font) {
        try {
            return font.create().getBaseFont();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
