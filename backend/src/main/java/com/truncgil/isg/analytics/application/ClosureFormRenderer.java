package com.truncgil.isg.analytics.application;

import com.truncgil.isg.settings.CompanyProfile;
import java.time.ZoneId;

/** Prints a closure form as PDF. */
public interface ClosureFormRenderer {

    /**
     * @param company printed at the top, as far as it is known
     * @param zone times are printed in this zone's local time
     */
    byte[] render(ClosureForm form, CompanyProfile company, ZoneId zone);
}
