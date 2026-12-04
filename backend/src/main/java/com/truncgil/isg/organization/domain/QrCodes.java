package com.truncgil.isg.organization.domain;

import java.security.SecureRandom;

/**
 * Generates the text printed in QR labels: a prefix ({@code L} for locations, {@code E} for
 * equipment) and 10 random characters without look-alikes such as 0/O and 1/I, which gives
 * about 10^15 combinations, so codes cannot be guessed.
 */
public final class QrCodes {

    public static final String LOCATION_PREFIX = "L";
    public static final String EQUIPMENT_PREFIX = "E";

    private static final char[] ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ".toCharArray();
    private static final int LENGTH = 10;
    private static final SecureRandom RANDOM = new SecureRandom();

    private QrCodes() {
    }

    public static String newCode(String prefix) {
        StringBuilder code = new StringBuilder(prefix).append('-');
        for (int i = 0; i < LENGTH; i++) {
            code.append(ALPHABET[RANDOM.nextInt(ALPHABET.length)]);
        }
        return code.toString();
    }
}
