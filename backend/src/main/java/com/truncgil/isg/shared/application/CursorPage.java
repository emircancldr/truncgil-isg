package com.truncgil.isg.shared.application;

import java.util.List;
import java.util.function.Function;

/**
 * A page of an ordered list that keeps growing, such as a timeline. Ask for the next page with
 * {@code after=<nextCursor>}; a null cursor means there is nothing more for now.
 */
public record CursorPage<T>(List<T> items, String nextCursor) {

    /** Builds a page from up to {@code limit + 1} rows, so a full page knows if more exist. */
    public static <T> CursorPage<T> of(List<T> rows, int limit, Function<T, String> cursor) {
        if (rows.size() <= limit) {
            return new CursorPage<>(rows, null);
        }
        List<T> page = rows.subList(0, limit);
        return new CursorPage<>(List.copyOf(page), cursor.apply(page.getLast()));
    }
}
