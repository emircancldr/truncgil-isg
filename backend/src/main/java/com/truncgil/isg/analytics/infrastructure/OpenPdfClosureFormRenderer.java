package com.truncgil.isg.analytics.infrastructure;

import static com.truncgil.isg.shared.infrastructure.pdf.PdfKit.heading;
import static com.truncgil.isg.shared.infrastructure.pdf.PdfKit.label;
import static com.truncgil.isg.shared.infrastructure.pdf.PdfKit.table;
import static com.truncgil.isg.shared.infrastructure.pdf.PdfKit.value;

import com.truncgil.isg.analytics.application.ClosureForm;
import com.truncgil.isg.analytics.application.ClosureForm.Event;
import com.truncgil.isg.analytics.application.ClosureForm.Header;
import com.truncgil.isg.analytics.application.ClosureForm.Photo;
import com.truncgil.isg.analytics.application.ClosureFormRenderer;
import com.truncgil.isg.analytics.application.Labels;
import com.truncgil.isg.settings.CompanyProfile;
import com.truncgil.isg.shared.infrastructure.pdf.PdfKit;
import java.io.IOException;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.openpdf.text.Document;
import org.openpdf.text.Element;
import org.openpdf.text.Image;
import org.openpdf.text.Paragraph;
import org.openpdf.text.Rectangle;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;
import org.springframework.stereotype.Component;

/**
 * Prints the closure form on A4: general information, due dates, sign-off, photos before and
 * after the repair, and the timeline. The sign-off row leaves room for wet signatures.
 */
@Component
class OpenPdfClosureFormRenderer implements ClosureFormRenderer {

    private static final PdfKit.Margins MARGINS = new PdfKit.Margins(40, 40, 40, 48);
    private static final String PATTERN = "dd.MM.yyyy HH:mm";

    @Override
    public byte[] render(ClosureForm form, CompanyProfile company, ZoneId zone) {
        DateTimeFormatter time = DateTimeFormatter.ofPattern(PATTERN).withZone(zone);
        Header h = form.header();
        return PdfKit.a4(MARGINS, "Trunçgil İSG · " + h.woNo() + " kapanış formu",
                (document, writer) -> {
                    Letterhead.add(document, company);
                    title(document, h, form.generatedAt(), time);
                    document.add(heading("Genel bilgiler"));
                    document.add(general(h));
                    document.add(heading("Süreler ve terminler"));
                    document.add(deadlines(h, time));
                    document.add(heading("Onaylar"));
                    document.add(signOff(h, time));
                    document.add(heading("Önce: bildirim fotoğrafları"));
                    document.add(photos(form.before(), time));
                    document.add(heading("Sonra: onarım kanıtı"));
                    document.add(photos(form.after(), time));
                    document.add(heading("Zaman çizelgesi"));
                    document.add(timeline(form.timeline(), time));
                });
    }

    private static void title(Document document, Header h, Instant generatedAt,
            DateTimeFormatter time) {
        document.add(new Paragraph("İŞ EMRİ KAPANIŞ FORMU", PdfKit.bold(16)));
        document.add(new Paragraph(h.woNo() + "  ·  " + Labels.status(h.status())
                + "  ·  Oluşturma: " + time.format(generatedAt), PdfKit.muted(9)));
        if (!h.closed()) {
            Paragraph draft = new Paragraph("Bu form iş emri kapanmadan üretildi; bilgiler "
                    + "kesinleşmemiştir.", PdfKit.bold(9));
            draft.setSpacingBefore(6);
            document.add(draft);
        }
    }

    private static PdfPTable general(Header h) {
        PdfPTable table = table(1.1f, 2f, 1.1f, 2f);
        row(table, "Başlık", h.title());
        pair(table, "Bildirim no", h.reportNos(), "Öncelik", Labels.priority(h.priority()));
        pair(table, "Birim", h.unit(), "Atanan personel", h.assignee());
        pair(table, "Kategori", h.category(), "Alan", h.location());
        pair(table, "Ekipman", h.equipment(), "Yeniden açılma",
                Integer.toString(h.reopenCount()));
        row(table, "Açıklama", h.description());
        row(table, "Geçici önlem", h.interimMeasure());
        row(table, "Çözüm notu", h.resolutionNote());
        return table;
    }

    private static PdfPTable deadlines(Header h, DateTimeFormatter time) {
        PdfPTable table = table(1.1f, 2f, 1.1f, 2f);
        pair(table, "Açılış", at(h.createdAt(), time), "Kapanış", at(h.closedAt(), time));
        pair(table, "Müdahale termini", at(h.responseDueAt(), time), "İşe başlama",
                kept(h.startedAt(), h.responseDueAt(), time));
        pair(table, "Çözüm termini", at(h.resolutionDueAt(), time), "Onarım",
                kept(h.resolvedAt(), h.resolutionDueAt(), time));
        row(table, "Toplam bekleme", duration(h.holdMinutes())
                + " (termin sayacı beklemede de işler)");
        return table;
    }

    private static PdfPTable signOff(Header h, DateTimeFormatter time) {
        PdfPTable table = table(1.4f, 2f, 1.3f, 1.6f);
        for (String column : List.of("Görev", "Ad soyad", "Tarih", "İmza")) {
            table.addCell(label(column));
        }
        signature(table, "İş emrini açan (İSG)", h.openedBy(), at(h.createdAt(), time));
        signature(table, "Onarımı yapan", h.assignee(), at(h.resolvedAt(), time));
        signature(table, "Doğrulayıp kapatan (İSG)", h.closedBy(), at(h.closedAt(), time));
        return table;
    }

    private static void signature(PdfPTable table, String role, String name, String at) {
        table.addCell(value(role));
        table.addCell(value(name));
        table.addCell(value(at));
        PdfPCell sign = PdfKit.cell("", PdfKit.regular(9), 1);
        sign.setMinimumHeight(30);
        table.addCell(sign);
    }

    private static PdfPTable photos(List<Photo> photos, DateTimeFormatter time) {
        PdfPTable table = table(1, 1, 1);
        if (photos.isEmpty()) {
            table.addCell(value("Fotoğraf yok.", 3));
            return table;
        }
        for (Photo photo : photos) {
            table.addCell(photo(photo, time));
        }
        table.getDefaultCell().setBorder(Rectangle.NO_BORDER);
        table.completeRow();
        return table;
    }

    private static PdfPCell photo(Photo photo, DateTimeFormatter time) {
        try {
            Image image = Image.getInstance(photo.jpeg());
            image.scaleToFit(160, 120);
            PdfPCell cell = new PdfPCell();
            cell.setBorderColor(PdfKit.LINE);
            cell.setPadding(4);
            cell.setHorizontalAlignment(Element.ALIGN_CENTER);
            cell.addElement(image);
            cell.addElement(new Paragraph(time.format(photo.takenAt()), PdfKit.muted(7.5f)));
            return cell;
        } catch (IOException | RuntimeException ex) {
            return value("Fotoğraf okunamadı.");
        }
    }

    private static PdfPTable timeline(List<Event> events, DateTimeFormatter time) {
        PdfPTable table = table(1.2f, 2f, 1.5f, 2.6f);
        for (String column : List.of("Tarih", "Olay", "Kişi", "Açıklama")) {
            table.addCell(label(column));
        }
        table.setHeaderRows(1);
        for (Event event : events) {
            table.addCell(value(time.format(event.at())));
            table.addCell(value(event.label()));
            table.addCell(value(event.actor() == null ? "Sistem" : event.actor()));
            table.addCell(value(event.note()));
        }
        return table;
    }

    private static void row(PdfPTable table, String name, String text) {
        table.addCell(label(name));
        table.addCell(value(text, 3));
    }

    private static void pair(PdfPTable table, String leftName, String left, String rightName,
            String right) {
        table.addCell(label(leftName));
        table.addCell(value(left));
        table.addCell(label(rightName));
        table.addCell(value(right));
    }

    private static String at(Instant instant, DateTimeFormatter time) {
        return instant == null ? null : time.format(instant);
    }

    /** The moment and whether it met the due date. */
    private static String kept(Instant done, Instant due, DateTimeFormatter time) {
        if (done == null) {
            return null;
        }
        return time.format(done) + (done.isAfter(due) ? " (gecikmeli)" : " (zamanında)");
    }

    private static String duration(long minutes) {
        return minutes / 60 + " sa " + minutes % 60 + " dk";
    }
}
