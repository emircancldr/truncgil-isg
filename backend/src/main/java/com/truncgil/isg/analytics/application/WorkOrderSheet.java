package com.truncgil.isg.analytics.application;

import java.time.ZoneId;
import java.util.List;

/** Writes work order rows as an Excel workbook (.xlsx). */
public interface WorkOrderSheet {

    /** @param zone dates are written in this zone's local time */
    byte[] write(List<ExportRow> rows, ZoneId zone);
}
