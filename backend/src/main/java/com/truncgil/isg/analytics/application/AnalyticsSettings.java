package com.truncgil.isg.analytics.application;

import java.time.ZoneId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * The plant's time zone ({@code isg.business-zone}, the same one that numbers documents by
 * year): trend points start at its midnight and files show its local time. The API itself
 * always speaks UTC.
 */
@Component
public class AnalyticsSettings {

    private final ZoneId zone;

    AnalyticsSettings(@Value("${isg.business-zone:Europe/Istanbul}") ZoneId zone) {
        this.zone = zone;
    }

    public ZoneId zone() {
        return zone;
    }
}
