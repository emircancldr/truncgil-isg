package com.truncgil.isg.user.application;

import java.util.List;

/** Reads and writes tabular files. Implemented with Apache POI and Commons CSV. */
public interface Spreadsheets {

    /**
     * Reads the first sheet of an Excel file (.xlsx or .xls) or a CSV file (comma or semicolon,
     * UTF-8 or Windows-1254) as rows of cell texts, header row included.
     *
     * @throws com.truncgil.isg.shared.domain.BusinessRuleException when the file cannot be read
     */
    List<List<String>> read(byte[] content);

    /** An .xlsx file with a header row and one example row. */
    byte[] template(List<String> headers, List<String> example);
}
