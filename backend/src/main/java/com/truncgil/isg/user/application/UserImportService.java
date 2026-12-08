package com.truncgil.isg.user.application;

import com.truncgil.isg.organization.UnitDirectory;
import com.truncgil.isg.organization.UnitRef;
import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.shared.domain.PasswordPolicy;
import com.truncgil.isg.user.application.ImportViews.ImportJobView;
import com.truncgil.isg.user.application.ImportViews.ImportResult;
import com.truncgil.isg.user.application.ImportViews.RowError;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.ImportJob;
import com.truncgil.isg.user.domain.ImportJobRepository;
import com.truncgil.isg.user.domain.Role;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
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

    private final Spreadsheets spreadsheets;
    private final AppUserRepository users;
    private final ImportJobRepository jobs;
    private final UserAccessManager access;
    private final UnitDirectory unitDirectory;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserProvider currentUser;
    private final Clock clock;
    private final AuditTrail audit;

    UserImportService(Spreadsheets spreadsheets, AppUserRepository users, ImportJobRepository jobs,
            UserAccessManager access, UnitDirectory unitDirectory,
            PasswordEncoder passwordEncoder, CurrentUserProvider currentUser, Clock clock,
            AuditTrail audit) {
        this.spreadsheets = spreadsheets;
        this.users = users;
        this.jobs = jobs;
        this.access = access;
        this.unitDirectory = unitDirectory;
        this.passwordEncoder = passwordEncoder;
        this.currentUser = currentUser;
        this.clock = clock;
        this.audit = audit;
    }

    @Transactional
    public ImportResult importEmployees(byte[] content, String fileName, String initialPassword) {
        PasswordPolicy.check(initialPassword);
        UUID actor = currentUser.require().id();
        List<EmployeeRow> rows = EmployeeRowParser.parse(spreadsheets.read(content));
        // One hash for all new users: hashing per row would take seconds with cost 12.
        Run run = new Run(actor, passwordEncoder.encode(initialPassword),
                access.assignableRoles(List.of(UserAccessManager.EMPLOYEE)));
        rows.forEach(row -> importRow(row, run));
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

    private void importRow(EmployeeRow row, Run run) {
        List<String> problems = new ArrayList<>(row.errors());
        UnitRef unit = null;
        Optional<AppUser> existing = Optional.empty();
        if (row.valid()) {
            if (row.unitCode() != null) {
                unit = run.units.computeIfAbsent(row.unitCode(), unitDirectory::findByCode)
                        .filter(UnitRef::active).orElse(null);
                if (unit == null) {
                    problems.add("Birim kodu bulunamadı veya pasif: " + row.unitCode());
                }
            }
            existing = users.findByEmployeeNo(row.employeeNo());
            if (emailTaken(row.email(), existing)) {
                problems.add("E-posta başka bir kullanıcıya ait: " + row.email());
            }
        }
        if (!problems.isEmpty()) {
            problems.forEach(p -> run.errors.add(
                    new RowError(row.rowNumber(), row.employeeNo(), p)));
            return;
        }
        AppUser user = existing.orElseGet(() -> newUser(row, run.initialHash));
        user.updateProfile(row.fullName(), row.email(), row.phone(), row.jobTitle());
        users.save(user);
        if (existing.isEmpty()) {
            access.grant(user, run.employeeRole, run.actor);
            run.created++;
        } else {
            run.updated++;
        }
        if (unit != null) {
            access.putMembership(user, unit.id(), row.memberRole(), row.jobTitle());
        }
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

    private AppUser newUser(EmployeeRow row, String initialHash) {
        AppUser user = new AppUser(row.employeeNo(), row.fullName(), initialHash);
        user.requirePasswordChange();
        return user;
    }

    private boolean emailTaken(String email, Optional<AppUser> owner) {
        if (email == null) {
            return false;
        }
        return users.findByEmailIgnoreCase(email)
                .filter(other -> owner.map(o -> !o.getId().equals(other.getId())).orElse(true))
                .isPresent();
    }

    /** State of one import while its rows are processed. */
    private static final class Run {

        private final UUID actor;
        private final String initialHash;
        private final List<Role> employeeRole;
        private final Map<String, Optional<UnitRef>> units = new HashMap<>();
        private final List<RowError> errors = new ArrayList<>();
        private int created;
        private int updated;

        private Run(UUID actor, String initialHash, List<Role> employeeRole) {
            this.actor = actor;
            this.initialHash = initialHash;
            this.employeeRole = employeeRole;
        }
    }

    private ImportJob load(UUID jobId) {
        return jobs.findById(jobId).orElseThrow(() -> new NotFoundException("Import", jobId));
    }
}
