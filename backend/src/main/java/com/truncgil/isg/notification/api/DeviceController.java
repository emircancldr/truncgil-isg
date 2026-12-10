package com.truncgil.isg.notification.api;

import com.truncgil.isg.notification.application.DeviceService;
import com.truncgil.isg.notification.application.DeviceStore.DeviceView;
import com.truncgil.isg.notification.domain.Platform;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Push token registration of the signed-in user's phones. */
@RestController
@RequestMapping("/api/v1/me/devices")
@Tag(name = "Me: devices", description = "Push notification targets")
class DeviceController {

    private final DeviceService devices;

    DeviceController(DeviceService devices) {
        this.devices = devices;
    }

    /**
     * A device and the token APNs or FCM gave the app. Tokens are letters, digits and
     * {@code : _ - .} only.
     */
    record RegisterDevice(@NotNull Platform platform,
            @NotBlank @Size(max = 512) @Pattern(regexp = "[A-Za-z0-9:_.\\-]+") String pushToken,
            @Size(max = 32) String appVersion) {
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(operationId = "registerDevice",
            summary = "Register or refresh this device's push token")
    DeviceView register(@Valid @RequestBody RegisterDevice body) {
        return devices.register(body.platform(), body.pushToken(), body.appVersion());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(operationId = "removeDevice",
            summary = "Stop push notifications to this device, for example on logout")
    void remove(@PathVariable UUID id) {
        devices.remove(id);
    }
}
