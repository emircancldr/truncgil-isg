package com.truncgil.isg.analytics.api;

/** Who may use dashboards, map layers and exports (implementation plan, section 4.3). */
final class AnalyticsPermissions {

    static final String ANY = "hasAnyAuthority('analytics.read.unit', 'analytics.read.all')";

    private AnalyticsPermissions() {
    }
}
