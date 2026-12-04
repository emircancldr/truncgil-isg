package com.truncgil.isg.report.domain;

/** Kind of hazard. Unsafe conditions and faults must be shown with at least one photo. */
public enum ReportType {
    UNSAFE_CONDITION(true),
    UNSAFE_ACT(false),
    NEAR_MISS(false),
    FAULT(true);

    private final boolean photoRequired;

    ReportType(boolean photoRequired) {
        this.photoRequired = photoRequired;
    }

    public boolean photoRequired() {
        return photoRequired;
    }
}
