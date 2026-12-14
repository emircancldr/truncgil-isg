package com.truncgil.isg.settings.application;

/** Turns an uploaded picture into the logo that is kept. */
public interface LogoProcessor {

    /**
     * Draws the picture anew as a PNG, smaller when it is large. Nothing else in the file, such
     * as metadata, survives.
     *
     * @throws com.truncgil.isg.shared.domain.BusinessRuleException {@code INVALID_LOGO} when the
     *     file is not a PNG or JPEG picture of a reasonable size
     */
    byte[] toPng(byte[] upload);
}
