package com.truncgil.isg.sla.application;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.sla.DueDates;
import com.truncgil.isg.sla.SlaPolicies;
import com.truncgil.isg.sla.domain.SlaPolicy;
import com.truncgil.isg.sla.domain.SlaPolicyRepository;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class SlaPolicyService implements SlaPolicies {

    private final SlaPolicyRepository policies;

    SlaPolicyService(SlaPolicyRepository policies) {
        this.policies = policies;
    }

    @Override
    public DueDates dueDates(Priority priority, Instant openedAt) {
        SlaPolicy policy = policies.findByPriorityAndActiveTrue(priority)
                .orElseThrow(() -> new BusinessRuleException("NO_SLA_POLICY",
                        "No active SLA policy for priority " + priority + "."));
        return new DueDates(policy.getId(), policy.responseDue(openedAt),
                policy.resolutionDue(openedAt));
    }
}
