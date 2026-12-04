package com.truncgil.isg.user.application;

import com.truncgil.isg.user.domain.ImportJob;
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
