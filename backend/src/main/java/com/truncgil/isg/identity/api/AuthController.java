package com.truncgil.isg.identity.api;

import com.truncgil.isg.identity.application.LoginService;
import com.truncgil.isg.identity.application.SessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Auth", description = "Login, token refresh, logout and password change")
class AuthController {

    private final LoginService loginService;
    private final SessionService sessionService;

    AuthController(LoginService loginService, SessionService sessionService) {
        this.loginService = loginService;
        this.sessionService = sessionService;
    }

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(operationId = "login", summary = "Sign in with employee number or e-mail",
            description = "5 wrong passwords lock the account for 15 minutes; at most 10 "
                    + "requests per minute from one address.")
    TokenResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return TokenResponse.from(
                loginService.login(request.login(), request.password(), http.getRemoteAddr()));
    }

    @PostMapping("/refresh")
    @SecurityRequirements
    @Operation(operationId = "refreshTokens",
            summary = "Exchange a refresh token for a new token pair",
            description = "Each refresh token works once. Presenting a used token ends the "
                    + "whole session.")
    TokenResponse refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return TokenResponse.from(sessionService.refresh(request.refreshToken()));
    }

    @PostMapping("/logout")
    @SecurityRequirements
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(operationId = "logout", summary = "End the session the refresh token belongs to")
    void logout(@Valid @RequestBody RefreshTokenRequest request) {
        sessionService.logout(request.refreshToken());
    }

    @PostMapping("/password")
    @Operation(operationId = "changePassword", summary = "Change the password",
            description = "Ends every session of the user and returns a new token pair.")
    TokenResponse changePassword(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePasswordRequest request) {
        return TokenResponse.from(sessionService.changePassword(
                UUID.fromString(jwt.getSubject()), request.currentPassword(),
                request.newPassword()));
    }
}
