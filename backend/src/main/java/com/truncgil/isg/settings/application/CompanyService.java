package com.truncgil.isg.settings.application;

import com.truncgil.isg.settings.CompanyProfile;
import com.truncgil.isg.settings.domain.SettingDefinition;
import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The company's name and logo. The name is an ordinary setting; the logo is a file of its own,
 * and its changes are logged like those of a setting with the key {@code company.logo}.
 */
@Service
@Transactional
public class CompanyService implements CompanyProfile {

    static final String LOGO_KEY = "company.logo";

    private final SettingStore settings;
    private final CompanyLogoStore logos;
    private final LogoProcessor processor;
    private final AuditTrail audit;
    private final CurrentUserProvider currentUser;
    private final Clock clock;

    CompanyService(SettingStore settings, CompanyLogoStore logos, LogoProcessor processor,
            AuditTrail audit, CurrentUserProvider currentUser, Clock clock) {
        this.settings = settings;
        this.logos = logos;
        this.processor = processor;
        this.audit = audit;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<String> name() {
        return settings.find(SettingDefinition.COMPANY_NAME.key())
                .map(stored -> stored.value().toString())
                .filter(name -> !name.isBlank());
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<byte[]> logo() {
        return logos.find();
    }

    @Transactional(readOnly = true)
    public CompanyView view() {
        return new CompanyView(name().orElse(null),
                logos.uploadedAt().map(at -> Long.toString(at.toEpochMilli())).orElse(null));
    }

    public CompanyView changeLogo(byte[] upload) {
        byte[] png = processor.toPng(upload);
        Optional<Instant> before = logos.uploadedAt();
        Instant now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        logos.save(png, currentUser.require().id(), now);
        log(before, Optional.of(now));
        return view();
    }

    /** Removing a logo that is not there changes nothing. */
    public void removeLogo() {
        Optional<Instant> before = logos.uploadedAt();
        if (before.isPresent()) {
            logos.delete();
            log(before, Optional.empty());
        }
    }

    private void log(Optional<Instant> before, Optional<Instant> after) {
        audit.changed("SETTING_CHANGED", SettingsService.AUDIT_ENTITY, LOGO_KEY, snapshot(before),
                snapshot(after));
    }

    private static Map<String, Instant> snapshot(Optional<Instant> uploadedAt) {
        return uploadedAt.map(at -> Map.of("uploadedAt", at)).orElse(null);
    }
}
