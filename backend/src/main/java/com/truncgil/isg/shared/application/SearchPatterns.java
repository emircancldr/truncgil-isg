package com.truncgil.isg.shared.application;

import java.util.Locale;

/** Builds {@code LIKE} patterns from free text typed by users. */
public final class SearchPatterns {

    private static final Locale LOWER_CASE_LOCALE = Locale.ROOT;

    private SearchPatterns() {
    }

    /**
     * Lower case "contains" pattern; {@code %}, {@code _} and {@code \} in the text match
     * literally. Blank text matches everything.
     */
    public static String contains(String text) {
        if (text == null || text.isBlank()) {
            return "%";
        }
        String escaped = text.strip().toLowerCase(LOWER_CASE_LOCALE)
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
