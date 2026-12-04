package com.truncgil.isg.user.application;

import com.truncgil.isg.user.application.ImportViews.RowError;
import java.io.IOException;
import java.io.StringWriter;
import java.io.UncheckedIOException;
import java.util.List;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;

/**
 * Error report as CSV that opens correctly in Turkish Excel: semicolon separated and starting
 * with a byte order mark so the Turkish letters are shown right.
 */
final class ImportErrorReport {

    private static final CSVFormat FORMAT = CSVFormat.DEFAULT.builder()
            .setDelimiter(';')
            .setHeader("Satır", "Sicil No", "Hata")
            .setRecordSeparator("\r\n")
            .get();

    private ImportErrorReport() {
    }

    static String csv(List<RowError> errors) {
        StringWriter out = new StringWriter().append('﻿');
        try (CSVPrinter printer = new CSVPrinter(out, FORMAT)) {
            for (RowError error : errors) {
                printer.printRecord(error.row(), error.employeeNo(), error.message());
            }
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return out.toString();
    }
}
