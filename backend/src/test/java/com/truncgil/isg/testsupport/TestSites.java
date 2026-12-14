package com.truncgil.isg.testsupport;

import java.util.concurrent.atomic.AtomicInteger;

/**
 * Places every test site on its own spot of the map. The tests share one database and a report
 * belongs to the site around its pin, so overlapping sites would take each other's reports.
 */
public final class TestSites {

    private static final double FIRST_LONGITUDE = 26;
    /** Sites are at most 0.01 degrees wide, so neighbours never touch. */
    private static final double STEP = 0.02;
    private static final AtomicInteger NEXT = new AtomicInteger();

    private TestSites() {
    }

    /** The western edge of the next free spot. */
    public static double nextLongitude() {
        return FIRST_LONGITUDE + NEXT.getAndIncrement() * STEP;
    }
}
