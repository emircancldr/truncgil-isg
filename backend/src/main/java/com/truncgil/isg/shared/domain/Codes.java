package com.truncgil.isg.shared.domain;

/** Rules for the short business codes of master data (site, unit, location, equipment...). */
public final class Codes {

    /** Letters, digits, dot, dash and underscore; starts with a letter or digit. */
    public static final String PATTERN = "^[A-Za-z0-9][A-Za-z0-9._-]*$";

    private Codes() {
    }
}
