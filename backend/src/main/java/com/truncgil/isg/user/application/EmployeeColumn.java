package com.truncgil.isg.user.application;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Columns of the employee import file. Headers are matched loosely: letter case, spaces,
 * punctuation and Turkish letters do not matter, so "SİCİL NO" and "sicil_no" both work.
 */
enum EmployeeColumn {
    EMPLOYEE_NO("Sicil No", true, "sicilno", "sicil", "sicilnumarasi"),
    FULL_NAME("Ad Soyad", true, "adsoyad", "adisoyadi", "adsoyadi", "isim"),
    EMAIL("E-posta", false, "eposta", "email", "mail"),
    PHONE("Telefon", false, "telefon", "tel", "gsm"),
    JOB_TITLE("Unvan", false, "unvan", "gorev", "pozisyon"),
    UNIT_CODE("Birim Kodu", false, "birimkodu", "birim"),
    MEMBER_ROLE("Birim Rolü", false, "birimrolu", "birimdekirolu");

    private static final Locale TURKISH = Locale.forLanguageTag("tr");

    private final String header;
    private final boolean required;
    private final List<String> aliases;

    EmployeeColumn(String header, boolean required, String... aliases) {
        this.header = header;
        this.required = required;
        this.aliases = List.of(aliases);
    }

    String header() {
        return header;
    }

    boolean required() {
        return required;
    }

    static Optional<EmployeeColumn> match(String header) {
        String key = normalize(header);
        return Arrays.stream(values()).filter(c -> c.aliases.contains(key)).findFirst();
    }

    static String normalize(String text) {
        String lower = text == null ? "" : text.strip().toLowerCase(TURKISH);
        return lower.replace('ı', 'i').replace('ş', 's').replace('ğ', 'g').replace('ü', 'u')
                .replace('ö', 'o').replace('ç', 'c').replaceAll("[^a-z0-9]", "");
    }
}
