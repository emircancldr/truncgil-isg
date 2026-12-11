package com.truncgil.isg.sla.api;

import com.truncgil.isg.sla.application.SlaTermsService;
import com.truncgil.isg.sla.application.SlaTermsService.SlaTerms;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** SLA terms for OHS specialists, who choose the priority of a new work order. */
@RestController
@RequestMapping("/api/v1/sla-policies")
@PreAuthorize("hasAuthority('report.review')")
@Tag(name = "SLA", description = "Response and resolution times per priority")
class SlaPolicyController {

    private final SlaTermsService terms;

    SlaPolicyController(SlaTermsService terms) {
        this.terms = terms;
    }

    @GetMapping
    @Operation(operationId = "listSlaPolicies",
            summary = "Active response and resolution times per priority, P1 first")
    List<SlaTerms> list() {
        return terms.active();
    }
}
