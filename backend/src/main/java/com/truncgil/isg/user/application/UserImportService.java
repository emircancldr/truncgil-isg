package com.truncgil.isg.user.application;

import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.shared.domain.PasswordPolicy;
import com.truncgil.isg.user.application.EmployeeRowCheck.CheckedRow;
import com.truncgil.isg.user.application.ImportViews.ImportJobView;
import com.truncgil.isg.user.application.ImportViews.ImportPreview;
import com.truncgil.isg.user.application.ImportViews.ImportResult;
import com.truncgil.isg.user.application.ImportViews.PreviewRow;
import com.truncgil.isg.user.application.ImportViews.RowError;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.ImportJob;
import com.truncgil.isg.user.domain.ImportJobRepository;
import com.truncgil.isg.user.domain.Role;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Imports employees from Excel or CSV. New employee numbers become users with the given initial
 * password, which must be changed at first login; known employee numbers are updated. Rows with
 * errors are skipped and reported, the others are saved.
 */
@Service
public class UserImportService {

    static final List<String> TEMPLATE_EXAMPLE = List.of("10042", "Ayşe Yılmaz",
            "ayse.yilmaz@ornek.com.tr", "0555 000 00 00", "Elektrik Teknisyeni", "ELEK",
            "Personel");
    private static final int MAX_LISTED_ERRORS = 100;
    private static final int MAX_PREVIEW_ROWS = 10;

    private final Spreadsheets spreadsheets;
    private final AppUserRepository users;
    private final ImportJobRepository jobs;
    private final UserAccessManager access;
    private final EmployeeRowCheck rowCheck;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserProvider currentUser;
    private final Clock clock;
    private final AuditTrail audit;

    UserImportService(Spreadsheets spreadsheets, AppUserRepository users, ImportJobRepository jobs,
            UserAccessManager access, EmployeeRowCheck rowCheck,
            PasswordEncoder passwordEncoder, CurrentUserProvider currentUser, Clock clock,
            AuditTrail audit) {
        this.spreadsheets = spreadsheets;
        this.users = users;
        this.jobs = jobs;
        this.access = access;
        this.rowCheck = rowCheck;
        this.passwordEncoder = passwordEncoder;
        this.currentUser = currentUser;
        this.clock = clock;
        this.audit = audit;
    }

    @Transactional
    public ImportResult importEmployees(byte[] content, String fileName, String initialPassword) {
        UUID actor = currentUser.require().id();
        List<EmployeeRow> rows = EmployeeRowParser.parse(spreadsheets.read(content));
        Run run = new Run(actor, initialPassword,
                access.assignableRoles(List.of(UserAccessManager.EMPLOYEE)));
        EmployeeRowCheck.Session check = rowCheck.start();
        rows.forEach(row -> importRow(check.check(row), run));
        int errorRows = (int) run.errors.stream().mapToInt(RowError::row).distinct().count();
        ImportJob job = new ImportJob(fileName, actor, clock.instant());
        job.complete(rows.size(), run.created + run.updated, errorRows,
                run.errors.isEmpty() ? null : ImportErrorReport.csv(run.errors), clock.instant());
        jobs.save(job);
        ImportResult result = new ImportResult(job.getId(), rows.size(), run.created,
                run.updated, errorRows, run.errors.stream().limit(MAX_LISTED_ERRORS).toList());
        audit.changed("USERS_IMPORTED", "IMPORT_JOB", job.getId(), null, Map.of("fileName",
                String.valueOf(fileName), "totalRows", rows.size(), "createdRows", run.created,
                "updatedRows", run.updated, "errorRows", errorRows));
        return result;
    }

    /** What {@link #importEmployees} would do with this file. Nothing is saved. */
    @Transactional(readOnly = true)
    public ImportPreview preview(byte[] content) {
        EmployeeRowCheck.Session check = rowCheck.start();
        List<CheckedRow> rows = EmployeeRowParser.parse(spreadsheets.read(content)).stream()
                .map(check::check).toList();
        List<CheckedRow> valid = rows.stream().filter(CheckedRow::valid).toList();
        int existing = (int) valid.stream().filter(row -> row.existing().isPresent()).count();
        return new ImportPreview(rows.size(), valid.size() - existing, existing,
                rows.size() - valid.size(),
                valid.stream().limit(MAX_PREVIEW_ROWS).map(PreviewRow::of).toList(),
                rows.stream().flatMap(UserImportService::errors).limit(MAX_LISTED_ERRORS)
                        .toList());
    }

    private void importRow(CheckedRow checked, Run run) {
        if (!checked.valid()) {
            errors(checked).forEach(run.errors::add);
            return;
        }
        EmployeeRow row = checked.row();
        AppUser user = checked.existing().orElseGet(() -> newUser(row, initialHash(run)));
        user.updateProfile(row.fullName(), row.email(), row.phone(), row.jobTitle());
        users.save(user);
        if (checked.existing().isEmpty()) {
            access.grant(user, run.employeeRole, run.actor);
            run.created++;
        } else {
            run.updated++;
        }
        if (checked.unit() != null) {
            access.putMembership(user, checked.unit().id(), row.memberRole(), row.jobTitle());
        }
    }

    private static Stream<RowError> errors(CheckedRow checked) {
        EmployeeRow row = checked.row();
        return checked.problems().stream()
                .map(problem -> new RowError(row.rowNumber(), row.employeeNo(), problem));
    }

    @Transactional(readOnly = true)
    public ImportJobView job(UUID jobId) {
        return ImportJobView.of(load(jobId));
    }

    /** The error report as CSV text, or empty when every row was imported. */
    @Transactional(readOnly = true)
    public Optional<String> errorReport(UUID jobId) {
        return Optional.ofNullable(load(jobId).getErrorReport());
    }

    public byte[] template() {
        List<String> headers = Arrays.stream(EmployeeColumn.values())
                .map(EmployeeColumn::header).toList();
        return spreadsheets.template(headers, TEMPLATE_EXAMPLE);
    }

    /**
     * One hash for all new users: hashing per row would take seconds with cost 12. A file that
     * only updates known employees needs no password.
     */
    private String initialHash(Run run) {
        if (run.initialHash == null) {
            PasswordPolicy.check(run.initialPassword);
            run.initialHash = passwordEncoder.encode(run.initialPassword);
        }
        return run.initialHash;
    }

    private AppUser newUser(EmployeeRow row, String initialHash) {
        AppUser user = new AppUser(row.employeeNo(), row.fullName(), initialHash);
        user.requirePasswordChange();
        return user;
    }

    /** State of one import while its rows are processed. */
    private static final class Run {

        private final UUID actor;
        private final String initialPassword;
        private final List<Role> employeeRole;
        private final List<RowError> errors = new ArrayList<>();
        private String initialHash;
        private int created;
        private int updated;

        private Run(UUID actor, String initialPassword, List<Role> employeeRole) {
            this.actor = actor;
            this.initialPassword = initialPassword;
            this.employeeRole = employeeRole;
        }
    }

    private ImportJob load(UUID jobId) {
        return jobs.findById(jobId).orElseThrow(() -> new NotFoundException("Import", jobId));
    }
}
