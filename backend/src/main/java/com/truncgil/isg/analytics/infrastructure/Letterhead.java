package com.truncgil.isg.analytics.infrastructure;

import com.truncgil.isg.settings.CompanyProfile;
import com.truncgil.isg.shared.infrastructure.pdf.PdfKit;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.Optional;
import org.openpdf.text.Document;
import org.openpdf.text.Element;
import org.openpdf.text.Image;
import org.openpdf.text.Phrase;
import org.openpdf.text.Rectangle;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;

/** The top of a printed form: the company's name on the left and its logo on the right. */
final class Letterhead {

    private static final float LOGO_WIDTH = 120;
    private static final float LOGO_HEIGHT = 42;

    private Letterhead() {
    }

    /** Adds nothing while the company has neither a name nor a logo. */
    static void add(Document document, CompanyProfile company) {
        Optional<String> name = company.name();
        Optional<byte[]> logo = company.logo();
        if (name.isEmpty() && logo.isEmpty()) {
            return;
        }
        PdfPTable table = PdfKit.table(3, 1);
        PdfPCell text = new PdfPCell(new Phrase(name.orElse(""), PdfKit.bold(11)));
        PdfPCell picture = logo.map(Letterhead::picture).orElseGet(PdfPCell::new);
        for (PdfPCell cell : List.of(text, picture)) {
            cell.setBorder(Rectangle.NO_BORDER);
            cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
            cell.setPaddingLeft(0);
            cell.setPaddingRight(0);
            table.addCell(cell);
        }
        table.setSpacingAfter(6);
        document.add(table);
    }

    private static PdfPCell picture(byte[] png) {
        try {
            Image image = Image.getInstance(png);
            image.scaleToFit(LOGO_WIDTH, LOGO_HEIGHT);
            PdfPCell cell = new PdfPCell(image, false);
            cell.setHorizontalAlignment(Element.ALIGN_RIGHT);
            return cell;
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
