package com.truncgil.isg.report.domain;

import static com.truncgil.isg.report.domain.ReportStatus.CLOSED;
import static com.truncgil.isg.report.domain.ReportStatus.CONVERTED;
import static com.truncgil.isg.report.domain.ReportStatus.DUPLICATE;
import static com.truncgil.isg.report.domain.ReportStatus.REJECTED;
import static com.truncgil.isg.report.domain.ReportStatus.SUBMITTED;
import static com.truncgil.isg.report.domain.ReportStatus.UNDER_REVIEW;

import com.truncgil.isg.shared.domain.ConflictException;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/** Allowed report state changes (implementation plan, section 5.2). */
public final class ReportTransitions {

    private static final Map<ReportStatus, Set<ReportStatus>> NEXT = Map.of(
            SUBMITTED, EnumSet.of(UNDER_REVIEW),
            UNDER_REVIEW, EnumSet.of(CONVERTED, DUPLICATE, REJECTED),
            CONVERTED, EnumSet.of(UNDER_REVIEW, CLOSED),
            DUPLICATE, EnumSet.of(UNDER_REVIEW, CLOSED),
            REJECTED, EnumSet.noneOf(ReportStatus.class),
            CLOSED, EnumSet.noneOf(ReportStatus.class));

    private ReportTransitions() {
    }

    public static boolean allowed(ReportStatus from, ReportStatus to) {
        return NEXT.get(from).contains(to);
    }

    static void check(ReportStatus from, ReportStatus to) {
        if (!allowed(from, to)) {
            throw new ConflictException("INVALID_TRANSITION",
                    "A report that is " + from + " cannot become " + to + ".");
        }
    }
}
