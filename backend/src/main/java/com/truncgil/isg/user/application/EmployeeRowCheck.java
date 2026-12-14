package com.truncgil.isg.user.application;

import com.truncgil.isg.organization.UnitDirectory;
import com.truncgil.isg.organization.UnitRef;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Component;

/**
 * Checks import rows against the database: the unit must be active and the e-mail free. The
 * preview and the import use the same checks, so the preview shows what the import will do.
 */
@Component
class EmployeeRowCheck {

    private final AppUserRepository users;
    private final UnitDirectory unitDirectory;

    EmployeeRowCheck(AppUserRepository users, UnitDirectory unitDirectory) {
        this.users = users;
        this.unitDirectory = unitDirectory;
    }

    /** Checks the rows of one file; looks every unit code up only once. */
    Session start() {
        return new Session();
    }

    /**
     * A row after all checks.
     *
     * @param existing the user with this employee number, whom the import would update
     * @param unit unit to assign, or null
     * @param problems why the row is skipped; empty for a row that is imported
     */
    record CheckedRow(EmployeeRow row, Optional<AppUser> existing, UnitRef unit,
            List<String> problems) {

        boolean valid() {
            return problems.isEmpty();
        }
    }

    final class Session {

        private final Map<String, Optional<UnitRef>> units = new HashMap<>();

        CheckedRow check(EmployeeRow row) {
            List<String> problems = new ArrayList<>(row.errors());
            if (!row.valid()) {
                return new CheckedRow(row, Optional.empty(), null, problems);
            }
            UnitRef unit = null;
            if (row.unitCode() != null) {
                unit = units.computeIfAbsent(row.unitCode(), unitDirectory::findByCode)
                        .filter(UnitRef::active).orElse(null);
                if (unit == null) {
                    problems.add("Birim kodu bulunamadı veya pasif: " + row.unitCode());
                }
            }
            Optional<AppUser> existing = users.findByEmployeeNo(row.employeeNo());
            if (emailTaken(row.email(), existing)) {
                problems.add("E-posta başka bir kullanıcıya ait: " + row.email());
            }
            return new CheckedRow(row, existing, unit, problems);
        }
    }

    private boolean emailTaken(String email, Optional<AppUser> owner) {
        if (email == null) {
            return false;
        }
        return users.findByEmailIgnoreCase(email)
                .filter(other -> owner.map(o -> !o.getId().equals(other.getId())).orElse(true))
                .isPresent();
    }
}
