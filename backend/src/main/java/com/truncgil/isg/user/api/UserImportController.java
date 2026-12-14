package com.truncgil.isg.user.api;

import com.truncgil.isg.user.application.ImportViews.ImportJobView;
import com.truncgil.isg.user.application.ImportViews.ImportPreview;
import com.truncgil.isg.user.application.ImportViews.ImportResult;
import com.truncgil.isg.user.application.UserImportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Bulk import of employees from Excel or CSV, with an error report for skipped rows. */
@RestController
@RequestMapping("/api/v1/admin/users/import")
@PreAuthorize("hasAuthority('admin.users')")
@Tag(name = "Admin: users")
class UserImportController {

    private static final String XLSX_VALUE =
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private static final MediaType XLSX = MediaType.parseMediaType(XLSX_VALUE);
    private static final MediaType CSV = new MediaType("text", "csv", StandardCharsets.UTF_8);

    private final UserImportService imports;

    UserImportController(UserImportService imports) {
        this.imports = imports;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(operationId = "importEmployees",
            summary = "Import employees", description = "Columns: Sicil No and Ad Soyad "
            + "(required), E-posta, Telefon, Unvan, Birim Kodu, Birim Rolü. New users get "
            + "initialPassword, required when the file has any, and must change it at first "
            + "login.")
    ImportResult importEmployees(@RequestPart("file") MultipartFile file,
            // A part of the body, not a parameter: URLs end up in access logs.
            @RequestPart(name = "initialPassword", required = false) String initialPassword)
            throws IOException {
        String fileName = file.getOriginalFilename() == null
                ? "import"
                : file.getOriginalFilename();
        return imports.importEmployees(file.getBytes(), fileName, initialPassword);
    }

    @PostMapping(value = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(operationId = "previewEmployeeImport",
            summary = "Check an import file without saving anything")
    ImportPreview preview(@RequestPart("file") MultipartFile file) throws IOException {
        return imports.preview(file.getBytes());
    }

    @GetMapping(value = "/template.xlsx", produces = XLSX_VALUE)
    @Operation(operationId = "getImportTemplate",
            summary = "Empty import file with the expected columns and an example row")
    ResponseEntity<byte[]> template() {
        return download(imports.template(), XLSX, "personel-sablonu.xlsx");
    }

    @GetMapping("/{jobId}")
    @Operation(operationId = "getImportJob")
    ImportJobView job(@PathVariable UUID jobId) {
        return imports.job(jobId);
    }

    @GetMapping(value = "/{jobId}/errors.csv", produces = "text/csv")
    @Operation(operationId = "getImportErrors",
            summary = "Rows that were skipped and why; 404 when every row was imported")
    ResponseEntity<byte[]> errorReport(@PathVariable UUID jobId) {
        return imports.errorReport(jobId)
                .map(csv -> download(csv.getBytes(StandardCharsets.UTF_8), CSV,
                        "ice-aktarma-hatalari.csv"))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    private static ResponseEntity<byte[]> download(byte[] body, MediaType type, String name) {
        return ResponseEntity.ok()
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(name).build().toString())
                .body(body);
    }
}
