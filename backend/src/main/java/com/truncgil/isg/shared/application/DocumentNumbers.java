package com.truncgil.isg.shared.application;

/**
 * Display numbers such as {@code BLD-2026-000123}: a prefix, the year in the business time zone
 * and a counter that starts again every year. Must be called inside the transaction that saves
 * the document, so a rolled back save does not leave a gap.
 */
public interface DocumentNumbers {

    String next(String prefix);
}
