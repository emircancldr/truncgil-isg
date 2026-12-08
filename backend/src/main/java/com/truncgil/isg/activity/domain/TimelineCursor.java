package com.truncgil.isg.activity.domain;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.time.Instant;
import java.time.format.DateTimeParseException;

/**
 * Position in a timeline: the moment of an entry and its id, written as
 * {@code 2026-12-08T10:15:30.123456Z_42}. Entries are written in the background and may be
 * stored out of order, so the moment comes first and the id only breaks ties.
 */
public record TimelineCursor(Instant occurredAt, long id) {

    public static final TimelineCursor START = new TimelineCursor(Instant.EPOCH, 0);

    public static TimelineCursor parse(String text) {
        if (text == null || text.isBlank()) {
            return START;
        }
        int separator = text.lastIndexOf('_');
        try {
            return new TimelineCursor(Instant.parse(text.substring(0, separator)),
                    Long.parseLong(text.substring(separator + 1)));
        } catch (DateTimeParseException | NumberFormatException
                | StringIndexOutOfBoundsException ex) {
            throw new BusinessRuleException("INVALID_CURSOR",
                    "Use the nextCursor of the previous page.");
        }
    }

    @Override
    public String toString() {
        return occurredAt + "_" + id;
    }
}
