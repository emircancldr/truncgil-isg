package com.truncgil.isg.sla.application;

import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.sla.domain.SlaPolicy;
import com.truncgil.isg.sla.domain.SlaPolicyRepository;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Administrators change the response and resolution times. There is exactly one policy per
 * priority, so policies are neither added nor removed. Every change is written to the audit log.
 */
@Service
@Transactional
public class SlaPolicyAdminService {

    static final String AUDIT_ENTITY = "SLA_POLICY";

    public record SlaPolicyView(UUID id, Priority priority, String name, int responseMinutes,
            int resolutionMinutes, Integer version) {

        static SlaPolicyView of(SlaPolicy policy) {
            return new SlaPolicyView(policy.getId(), policy.getPriority(), policy.getName(),
                    policy.getResponseMinutes(), policy.getResolutionMinutes(),
                    policy.getVersion());
        }
    }

    /** At most 30 days to respond and a year to resolve, which catches a mistyped zero. */
    public record UpdateSlaPolicy(@NotNull @Min(1) @Max(43_200) Integer responseMinutes,
            @NotNull @Min(1) @Max(525_600) Integer resolutionMinutes) {
    }

    private final SlaPolicyRepository policies;
    private final AuditTrail audit;

    SlaPolicyAdminService(SlaPolicyRepository policies, AuditTrail audit) {
        this.policies = policies;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<SlaPolicyView> list() {
        return policies.findAllByActiveTrueOrderByPriorityAsc().stream()
                .map(SlaPolicyView::of)
                .toList();
    }

    public SlaPolicyView update(UUID id, int version, UpdateSlaPolicy command) {
        SlaPolicy policy = policies.findById(id)
                .orElseThrow(() -> new NotFoundException("SlaPolicy", id));
        policy.checkVersion(version);
        SlaPolicyView before = SlaPolicyView.of(policy);
        policy.changeTerms(command.responseMinutes(), command.resolutionMinutes());
        SlaPolicyView after = SlaPolicyView.of(policies.saveAndFlush(policy));
        audit.changed("SLA_POLICY_CHANGED", AUDIT_ENTITY, id, before, after);
        return after;
    }
}
