package com.truncgil.isg.analytics.infrastructure;

import com.truncgil.isg.analytics.application.ExportRow;
import com.truncgil.isg.analytics.application.WorkOrderSheet;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;
import org.springframework.stereotype.Component;

/**
 * Streams the rows into an .xlsx file, keeping only 100 rows in memory; closing the workbook
 * deletes its temporary files. Texts are written as plain string cells, so a title such as
 * {@code =1+1} is never evaluated as a formula.
 */
@Component
class PoiWorkOrderSheet implements WorkOrderSheet {

    private static final String[] HEADERS = {
        "İş emri no", "Bildirim no", "Başlık", "Durum", "Öncelik", "Birim", "Atanan personel",
        "Kategori", "Alan", "Ekipman", "Açılış", "Müdahale termini", "Çözüm termini",
        "Başlama", "Çözüm", "Kapanış", "Gecikmede"
    };
    private static final int[] WIDTHS = {16, 16, 40, 16, 12, 24, 22, 22, 24, 22, 17, 17, 17, 17,
        17, 17, 11};
    private static final int WINDOW = 100;

    @Override
    public byte[] write(List<ExportRow> rows, ZoneId zone) {
        try (SXSSFWorkbook workbook = new SXSSFWorkbook(WINDOW);
                ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            workbook.setCompressTempFiles(true);
            Sheet sheet = workbook.createSheet("İş emirleri");
            CellStyle date = workbook.createCellStyle();
            date.setDataFormat(workbook.createDataFormat().getFormat("dd.mm.yyyy hh:mm"));
            header(workbook, sheet);
            int r = 1;
            for (ExportRow row : rows) {
                write(sheet.createRow(r++), row, zone, date);
            }
            sheet.createFreezePane(0, 1);
            sheet.setAutoFilter(new CellRangeAddress(0, Math.max(0, r - 1), 0,
                    HEADERS.length - 1));
            workbook.write(out);
            return out.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static void header(SXSSFWorkbook workbook, Sheet sheet) {
        CellStyle bold = workbook.createCellStyle();
        Font font = workbook.createFont();
        font.setBold(true);
        bold.setFont(font);
        Row header = sheet.createRow(0);
        for (int i = 0; i < HEADERS.length; i++) {
            Cell cell = header.createCell(i);
            cell.setCellValue(HEADERS[i]);
            cell.setCellStyle(bold);
            sheet.setColumnWidth(i, WIDTHS[i] * 256);
        }
    }

    private static void write(Row out, ExportRow row, ZoneId zone, CellStyle date) {
        String[] texts = {row.woNo(), row.reportNo(), row.title(), row.status(), row.priority(),
            row.unit(), row.assignee(), row.category(), row.location(), row.equipment()};
        int c = 0;
        for (String text : texts) {
            Cell cell = out.createCell(c++);
            if (text != null) {
                cell.setCellValue(text);
            }
        }
        Instant[] dates = {row.createdAt(), row.responseDueAt(), row.resolutionDueAt(),
            row.startedAt(), row.resolvedAt(), row.closedAt()};
        for (Instant instant : dates) {
            Cell cell = out.createCell(c++);
            if (instant != null) {
                cell.setCellValue(LocalDateTime.ofInstant(instant, zone));
                cell.setCellStyle(date);
            }
        }
        out.createCell(c).setCellValue(row.overdue() ? "Evet" : "Hayır");
    }
}
