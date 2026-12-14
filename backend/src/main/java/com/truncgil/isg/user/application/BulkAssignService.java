package com.truncgil.isg.user.application;

import com.truncgil.isg.organization.UnitRef;
import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.application.SearchPatterns;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.user.application.UserViews.Membership;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.Role;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Bulk role and unit assignment. All users change in one transaction or none does; the request
 * and the users it reached are written to the audit log as one entry.
 */
@Service
public class BulkAssignService {

    static final int MAX_USERS = 5000;

    private final AppUserRepository users;
    private final UserQueries queries;
    private final UserAccessManager access;
    private final CurrentUserProvider currentUser;
    private final AuditTrail audit;

    BulkAssignService(AppUserRepository users, UserQueries queries, UserAccessManager access,
            CurrentUserProvider currentUser, AuditTrail audit) {
        this.users = users;
        this.queries = queries;
        this.access = access;
        this.currentUser = currentUser;
        this.audit = audit;
    }

    @Transactional
    public BulkAssignCommand.Result assign(BulkAssignCommand command) {
        List<Role> added = access.assignableRoles(orEmpty(command.addRoles()));
        List<Role> removed = access.assignableRoles(orEmpty(command.removeRoles()));
        if (added.isEmpty() && removed.isEmpty() && command.unit() == null) {
            throw new BusinessRuleException("NOTHING_TO_ASSIGN",
                    "Give roles to add or remove, or a unit to assign.");
        }
        Membership membership = membership(command.unit());
        List<UUID> ids = targets(command);
        UUID actor = currentUser.require().id();
        boolean removesAdmin = orEmpty(command.removeRoles())
                .contains(UserAccessManager.SYSTEM_ADMIN);
        if (ids.contains(actor) && removesAdmin) {
            throw new BusinessRuleException("CANNOT_CHANGE_OWN_ACCESS",
                    "You cannot remove your own administrator role.");
        }
        for (UUID id : ids) {
            AppUser user = users.findById(id).orElseThrow(() -> new BusinessRuleException(
                    "UNKNOWN_USER", "User " + id + " does not exist."));
            access.revoke(user, removed);
            access.grant(user, added, actor);
            if (command.unit() != null) {
                access.putMembership(user, command.unit().unitId(), command.unit().memberRole(),
                        command.unit().title());
            }
        }
        Map<String, Object> change = new LinkedHashMap<>();
        change.put("addRoles", orEmpty(command.addRoles()));
        change.put("removeRoles", orEmpty(command.removeRoles()));
        change.put("unit", membership);
        change.put("userIds", ids);
        audit.changed("USERS_BULK_ASSIGNED", UserChangeLog.ENTITY, null, null, change);
        return new BulkAssignCommand.Result(ids.size());
    }

    /** The unit as the log shows it, with its name; a unit that is not active is refused. */
    private Membership membership(BulkAssignCommand.UnitAssignment unit) {
        if (unit == null) {
            return null;
        }
        UnitRef ref = access.activeUnit(unit.unitId());
        return new Membership(ref.id(), ref.code(), ref.name(), unit.memberRole().name(),
                unit.title());
    }

    private List<UUID> targets(BulkAssignCommand command) {
        boolean byIds = command.userIds() != null && !command.userIds().isEmpty();
        if (byIds == (command.filter() != null)) {
            throw new BusinessRuleException("INVALID_SELECTION",
                    "Choose users either by userIds or by filter.");
        }
        if (byIds) {
            return command.userIds().stream().distinct().toList();
        }
        UserFilter filter = command.filter();
        List<UUID> ids = queries.searchIds(SearchPatterns.contains(filter.q()), filter.status(),
                filter.unitId(), filter.roleCode());
        if (ids.size() > MAX_USERS) {
            throw new BusinessRuleException("TOO_MANY_USERS",
                    "The filter matches more than " + MAX_USERS + " users; narrow it down.");
        }
        return ids;
    }

    private static List<String> orEmpty(List<String> values) {
        return values == null ? List.of() : values;
    }
}
