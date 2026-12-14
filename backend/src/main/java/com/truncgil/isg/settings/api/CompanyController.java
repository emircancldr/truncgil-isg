package com.truncgil.isg.settings.api;

import com.truncgil.isg.settings.application.CompanyService;
import com.truncgil.isg.settings.application.CompanyView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.IOException;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * The company this installation belongs to. Every signed-in user sees its name and logo; the
 * name is changed as the setting {@code company.name}.
 */
@RestController
@Tag(name = "Company")
class CompanyController {

    private final CompanyService service;

    CompanyController(CompanyService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/company")
    @Operation(operationId = "getCompany", summary = "The company's name and logo version")
    CompanyView company() {
        return service.view();
    }

    @GetMapping(value = "/api/v1/company/logo.png", produces = MediaType.IMAGE_PNG_VALUE)
    @Operation(operationId = "getCompanyLogo", summary = "The company's logo; 404 without one",
            description = "Add ?v=<logoVersion> to the address: the answer is cached for a day.")
    ResponseEntity<byte[]> logo() {
        return service.logo()
                .map(png -> ResponseEntity.ok()
                        .contentType(MediaType.IMAGE_PNG)
                        .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate())
                        .body(png))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping(value = "/api/v1/admin/company/logo",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('admin.settings')")
    @Operation(operationId = "changeCompanyLogo",
            summary = "Upload the company's logo, a PNG or JPEG picture of at most 5 MB")
    CompanyView changeLogo(@RequestPart("file") MultipartFile file) throws IOException {
        return service.changeLogo(file.getBytes());
    }

    @DeleteMapping("/api/v1/admin/company/logo")
    @PreAuthorize("hasAuthority('admin.settings')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(operationId = "removeCompanyLogo", summary = "Go back to showing no logo")
    void removeLogo() {
        service.removeLogo();
    }
}
