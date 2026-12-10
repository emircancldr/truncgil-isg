package com.truncgil.isg.report.api;

import com.truncgil.isg.report.application.ReportQueryService;
import com.truncgil.isg.report.application.ReportViews.ReportSummary;
import com.truncgil.isg.shared.api.PageResponse;
import com.truncgil.isg.shared.api.Pages;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Me")
class MyReportsController {

    private final ReportQueryService queries;

    MyReportsController(ReportQueryService queries) {
        this.queries = queries;
    }

    @GetMapping("/api/v1/me/reports")
    @Operation(operationId = "listMyReports",
            summary = "Reports sent by the current user, newest first")
    PageResponse<ReportSummary> mine(
            @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return PageResponse.from(queries.mine(Pages.checked(pageable)));
    }
}
