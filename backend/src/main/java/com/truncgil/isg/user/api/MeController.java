package com.truncgil.isg.user.api;

import com.truncgil.isg.user.application.ProfileService;
import com.truncgil.isg.user.application.UserProfile;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/me")
@Tag(name = "Me", description = "The signed-in user")
class MeController {

    private final ProfileService profiles;

    MeController(ProfileService profiles) {
        this.profiles = profiles;
    }

    @GetMapping
    @Operation(operationId = "getMe",
            summary = "Profile, roles, permissions and unit memberships of the current user")
    UserProfile me(@AuthenticationPrincipal Jwt jwt) {
        return profiles.profile(UUID.fromString(jwt.getSubject()));
    }

    @PostMapping("/kvkk-consent")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(operationId = "giveKvkkConsent",
            summary = "Accept the privacy notice (KVKK) shown at first login",
            description = "Records the time of the first acceptance; repeating it changes nothing.")
    void giveKvkkConsent(@AuthenticationPrincipal Jwt jwt) {
        profiles.giveKvkkConsent(UUID.fromString(jwt.getSubject()));
    }
}
