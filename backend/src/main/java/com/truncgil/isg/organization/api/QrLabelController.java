package com.truncgil.isg.organization.api;

import com.truncgil.isg.organization.application.QrLabelService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Printable QR labels for locations and equipment. */
@RestController
@RequestMapping("/api/v1/admin/qr-labels.pdf")
@PreAuthorize("hasAuthority('admin.organization')")
@Tag(name = "Admin: QR labels")
class QrLabelController {

    private final QrLabelService service;

    QrLabelController(QrLabelService service) {
        this.service = service;
    }

    @GetMapping(produces = MediaType.APPLICATION_PDF_VALUE)
    @Operation(operationId = "printQrLabels",
            summary = "QR labels of the chosen locations and equipment, 24 to an A4 page",
            description = "Pass ids as repeated or comma separated parameters; at most 240.")
    ResponseEntity<byte[]> print(@RequestParam(defaultValue = "") List<UUID> locationIds,
            @RequestParam(defaultValue = "") List<UUID> equipmentIds) {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename("qr-etiketleri.pdf").build().toString())
                .body(service.print(locationIds, equipmentIds));
    }
}
