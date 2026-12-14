package com.truncgil.isg.user.application;

import com.truncgil.isg.organization.UnitRef;
import com.truncgil.isg.user.application.EmployeeRowCheck.CheckedRow;
import com.truncgil.isg.user.domain.ImportJob;
import com.truncgil.isg.user.domain.MemberRole;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Response bodies of the employee import. */
public final class ImportViews {

    private ImportViews() {
    }

    /**
     * Outcome of an import. {@code errors} lists at most the first 100 problems; the full list is
     * in the error report.
     */
    public record ImportResult(UUID jobId, int totalRows, int createdRows, int updatedRows,
            int errorRows, List<RowError> errors) {
    }

    /**
     * What an import of the file would do. {@code rows} holds the first 10 rows as they were
     * read, {@code errors} at most the first 100 problems.
     */
    public record ImportPreview(int totalRows, int newRows, int existingRows, int errorRows,
            List<PreviewRow> rows, List<RowError> errors) {
    }

    /** @param existing the employee number is known, so the import updates that user */
    public record PreviewRow(int row, String employeeNo, String fullName, String email,
            String phone, String jobTitle, String unitName, MemberRole memberRole,
            boolean existing) {

        static PreviewRow of(CheckedRow checked) {
            EmployeeRow row = checked.row();
            UnitRef unit = checked.unit();
            return new PreviewRow(row.rowNumber(), row.employeeNo(), row.fullName(),
                    row.email(), row.phone(), row.jobTitle(), unit == null ? null : unit.name(),
                    row.memberRole(), checked.existing().isPresent());
        }
    }

    /** @param row row number as shown in Excel (the header is row 1) */
    public record RowError(int row, String employeeNo, String message) {
    }

    public record ImportJobView(UUID id, String fileName, String status, int totalRows,
            int successRows, int errorRows, boolean hasErrorReport, UUID createdBy,
            Instant createdAt, Instant completedAt) {

        static ImportJobView of(ImportJob job) {
            return new ImportJobView(job.getId(), job.getFileName(), job.getStatus(),
                    job.getTotalRows(), job.getSuccessRows(), job.getErrorRows(),
                    job.getErrorReport() != null, job.getCreatedBy(), job.getCreatedAt(),
                    job.getCompletedAt());
        }
    }
}
