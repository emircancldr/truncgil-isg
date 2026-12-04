package com.truncgil.isg.shared.domain;

import java.util.Collection;
import java.util.Optional;

/**
 * How many records a user may see for an action: only their own, their units' or all of them.
 * Scopes come from permissions named {@code <action>.own}, {@code <action>.unit} and
 * {@code <action>.all}, for example {@code workorder.read.unit}. The widest one wins.
 */
public enum RecordScope {
    OWN,
    UNIT,
    ALL;

    public static Optional<RecordScope> resolve(Collection<String> authorities, String action) {
        if (authorities.contains(action + ".all")) {
            return Optional.of(ALL);
        }
        if (authorities.contains(action + ".unit")) {
            return Optional.of(UNIT);
        }
        if (authorities.contains(action + ".own")) {
            return Optional.of(OWN);
        }
        return Optional.empty();
    }
}
