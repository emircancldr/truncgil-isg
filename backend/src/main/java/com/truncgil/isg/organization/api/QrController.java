package com.truncgil.isg.organization.api;

import com.truncgil.isg.organization.application.QrResolution;
import com.truncgil.isg.organization.application.QrService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Resolves scanned QR labels for every signed-in user, so the report form fills itself. */
@RestController
@RequestMapping("/api/v1/qr")
@Tag(name = "QR")
class QrController {

    private final QrService service;

    QrController(QrService service) {
        this.service = service;
    }

    @GetMapping("/{code}")
    @Operation(operationId = "resolveQrCode",
            summary = "Location or equipment behind a QR label, with the map centre")
    QrResolution resolve(@PathVariable String code) {
        return service.resolve(code);
    }
}
