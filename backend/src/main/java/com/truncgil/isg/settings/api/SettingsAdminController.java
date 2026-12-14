package com.truncgil.isg.settings.api;

import com.truncgil.isg.settings.application.SettingView;
import com.truncgil.isg.settings.application.SettingsService;
import com.truncgil.isg.shared.api.ETags;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** System settings. Changes need the setting's ETag in {@code If-Match}. */
@RestController
@RequestMapping("/api/v1/admin/settings")
@PreAuthorize("hasAuthority('admin.settings')")
@Tag(name = "Admin: settings")
class SettingsAdminController {

    private final SettingsService service;

    SettingsAdminController(SettingsService service) {
        this.service = service;
    }

    /** A new value: true or false, a whole number or a text, depending on the setting. */
    record UpdateSetting(@NotNull Object value) {
    }

    @GetMapping
    @Operation(operationId = "listSettings")
    List<SettingView> list() {
        return service.list();
    }

    @GetMapping("/{key}")
    @Operation(operationId = "getSetting")
    ResponseEntity<SettingView> get(@PathVariable String key) {
        SettingView view = service.get(key);
        return ETags.ok(view, view.version());
    }

    @PutMapping("/{key}")
    @Operation(operationId = "updateSetting",
            summary = "Change a setting; the change is written to the audit log")
    ResponseEntity<SettingView> update(@PathVariable String key,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody UpdateSetting body) {
        SettingView view = service.update(key, ETags.version(ifMatch), body.value());
        return ETags.ok(view, view.version());
    }
}
