package com.truncgil.isg.settings;

import java.util.Optional;

/** The company this installation belongs to, as printed forms and the apps show it. */
public interface CompanyProfile {

    /** The company's name, or empty while no administrator has given one. */
    Optional<String> name();

    /** The company's logo as a PNG of at most 600 pixels wide or high. */
    Optional<byte[]> logo();
}
