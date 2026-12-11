package com.truncgil.isg.sla.application;

import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.sla.domain.SlaPolicy;
import com.truncgil.isg.sla.domain.SlaPolicyRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The active SLA terms, so triage can show the due dates a priority will give. */
@Service
@Transactional(readOnly = true)
public class SlaTermsService {

    /** Response and resolution times of one priority, counted from when the work is opened. */
    public record SlaTerms(Priority priority, String name, int responseMinutes,
            int resolutionMinutes) {
    }

    private final SlaPolicyRepository policies;

    SlaTermsService(SlaPolicyRepository policies) {
        this.policies = policies;
    }

    public List<SlaTerms> active() {
        return policies.findAllByActiveTrueOrderByPriorityAsc().stream()
                .map(SlaTermsService::terms)
                .toList();
    }

    private static SlaTerms terms(SlaPolicy policy) {
        return new SlaTerms(policy.getPriority(), policy.getName(), policy.getResponseMinutes(),
                policy.getResolutionMinutes());
    }
}
