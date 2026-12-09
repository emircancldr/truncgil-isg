package com.truncgil.isg.analytics.application;

import java.time.ZoneId;

/** Prints a closure form as PDF. */
public interface ClosureFormRenderer {

    /** @param zone times are printed in this zone's local time */
    byte[] render(ClosureForm form, ZoneId zone);
}
