package com.truncgil.isg.report.domain;

/** Lifecycle of a report; triage moves it on from SUBMITTED (day 7). */
public enum ReportStatus {
    SUBMITTED,
    UNDER_REVIEW,
    CONVERTED,
    DUPLICATE,
    REJECTED,
    CLOSED
}
