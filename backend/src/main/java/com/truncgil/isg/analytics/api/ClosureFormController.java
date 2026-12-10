package com.truncgil.isg.analytics.api;

import com.truncgil.isg.analytics.application.ClosureFormService.PrintedForm;
import com.truncgil.isg.analytics.application.ClosureFormService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** Printable work order closure forms. */
@RestController
@PreAuthorize(AnalyticsPermissions.ANY)
@Tag(name = "Exports")
class ClosureFormController {

    private final ClosureFormService service;

    ClosureFormController(ClosureFormService service) {
        this.service = service;
    }

    @GetMapping(value = "/api/v1/work-orders/{id}/closure-form.pdf",
            produces = MediaType.APPLICATION_PDF_VALUE)
    @Operation(operationId = "printClosureForm",
            summary = "Closure form with photos before and after, timeline and sign-off",
            description = "A work order that is not closed yet is printed as a draft.")
    ResponseEntity<byte[]> closureForm(@PathVariable UUID id) {
        PrintedForm form = service.print(id);
        return Downloads.file(form.pdf(), MediaType.APPLICATION_PDF_VALUE,
                form.woNo() + "-kapanis-formu.pdf");
    }
}
