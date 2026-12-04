package com.truncgil.isg.shared.api;

import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** Paging rules shared by list endpoints (implementation plan, section 9.6). */
public final class Pages {

    public static final int MAX_SIZE = 100;

    private Pages() {
    }

    /**
     * Keeps the page size at {@value #MAX_SIZE} or below and allows sorting only by the given
     * properties, so clients cannot sort by internal fields or break the query.
     *
     * @throws InvalidSortException for any other sort property
     */
    public static Pageable checked(Pageable pageable, String... sortable) {
        List<String> allowed = List.of(sortable);
        for (Sort.Order order : pageable.getSort()) {
            if (!allowed.contains(order.getProperty())) {
                throw new InvalidSortException(order.getProperty(), allowed);
            }
        }
        if (pageable.getPageSize() <= MAX_SIZE) {
            return pageable;
        }
        return PageRequest.of(pageable.getPageNumber(), MAX_SIZE, pageable.getSort());
    }

    /** A list was requested with a sort property it does not support (answered with 400). */
    public static class InvalidSortException extends RuntimeException {

        InvalidSortException(String property, List<String> allowed) {
            super("Cannot sort by " + property + ". Use one of: " + String.join(", ", allowed));
        }
    }
}
