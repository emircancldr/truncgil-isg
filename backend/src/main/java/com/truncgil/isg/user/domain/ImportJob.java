package com.truncgil.isg.user.domain;

import com.truncgil.isg.shared.domain.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/**
 * One bulk import of employees from Excel or CSV. Rows with errors are skipped and listed in the
 * error report, which is kept as CSV text.
 */
@Entity
@Table(name = "import_job")
public class ImportJob {

    public static final String TYPE_USERS = "USERS";
    public static final String STATUS_COMPLETED = "COMPLETED";

    @Id
    private UUID id;

    @Column(nullable = false, length = 32)
    private String type;

    @Column(nullable = false, length = 16)
    private String status;

    @Column(nullable = false)
    private String fileName;

    private int totalRows;

    private int successRows;

    private int errorRows;

    private String errorReport;

    private UUID createdBy;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant completedAt;

    protected ImportJob() {
    }

    public ImportJob(String fileName, UUID createdBy, Instant now) {
        this.id = UuidV7.generate();
        this.type = TYPE_USERS;
        this.status = STATUS_COMPLETED;
        this.fileName = fileName;
        this.createdBy = createdBy;
        this.createdAt = now;
    }

    public void complete(int totalRows, int successRows, int errorRows, String errorReport,
            Instant now) {
        this.totalRows = totalRows;
        this.successRows = successRows;
        this.errorRows = errorRows;
        this.errorReport = errorReport;
        this.completedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public String getType() {
        return type;
    }

    public String getStatus() {
        return status;
    }

    public String getFileName() {
        return fileName;
    }

    public int getTotalRows() {
        return totalRows;
    }

    public int getSuccessRows() {
        return successRows;
    }

    public int getErrorRows() {
        return errorRows;
    }

    public String getErrorReport() {
        return errorReport;
    }

    public UUID getCreatedBy() {
        return createdBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }
}
