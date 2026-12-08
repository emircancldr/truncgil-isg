package com.truncgil.isg.user.application;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.user.domain.MemberRole;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Turns spreadsheet rows into {@link EmployeeRow}s and checks everything that needs no database:
 * required values, lengths, e-mail format, unit role and duplicates inside the file. Messages
 * are in Turkish because they end up in the error report for administrators.
 */
final class EmployeeRowParser {

    static final int MAX_ROWS = 5000;

    private static final Pattern EMPLOYEE_NO = Pattern.compile(UserCommands.EMPLOYEE_NO_PATTERN);
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]++@([^@\\s]++)$");

    private EmployeeRowParser() {
    }

    /**
     * One {@code @}, no spaces and a dotted domain without empty labels. The domain is checked
     * in code: a repeated regex group would recurse once per label (Sonar S5998).
     */
    static boolean validEmail(String email) {
        if (email.length() > 254) {
            return false;
        }
        Matcher matcher = EMAIL.matcher(email);
        if (!matcher.matches()) {
            return false;
        }
        String domain = matcher.group(1);
        return domain.indexOf('.') > 0 && !domain.endsWith(".") && !domain.contains("..");
    }

    static List<EmployeeRow> parse(List<List<String>> rows) {
        if (rows.isEmpty()) {
            throw new BusinessRuleException("EMPTY_FILE", "The file has no rows.");
        }
        Map<EmployeeColumn, Integer> columns = columns(rows.getFirst());
        List<EmployeeRow> result = new ArrayList<>();
        Map<String, Integer> employeeNos = new HashMap<>();
        Map<String, Integer> emails = new HashMap<>();
        for (int i = 1; i < rows.size(); i++) {
            List<String> cells = rows.get(i);
            if (cells.stream().allMatch(c -> c == null || c.isBlank())) {
                continue;
            }
            if (result.size() == MAX_ROWS) {
                throw new BusinessRuleException("TOO_MANY_ROWS",
                        "A file may contain at most " + MAX_ROWS + " employees.");
            }
            result.add(row(i + 1, cells, columns, employeeNos, emails));
        }
        return result;
    }

    private static Map<EmployeeColumn, Integer> columns(List<String> header) {
        Map<EmployeeColumn, Integer> columns = new EnumMap<>(EmployeeColumn.class);
        for (int i = 0; i < header.size(); i++) {
            int index = i;
            EmployeeColumn.match(header.get(i)).ifPresent(c -> columns.putIfAbsent(c, index));
        }
        List<String> missing = new ArrayList<>();
        for (EmployeeColumn column : EmployeeColumn.values()) {
            if (column.required() && !columns.containsKey(column)) {
                missing.add(column.header());
            }
        }
        if (!missing.isEmpty()) {
            throw new BusinessRuleException("MISSING_COLUMNS",
                    "Required columns are missing: " + String.join(", ", missing));
        }
        return columns;
    }

    private static EmployeeRow row(int rowNumber, List<String> cells,
            Map<EmployeeColumn, Integer> columns, Map<String, Integer> employeeNos,
            Map<String, Integer> emails) {
        List<String> errors = new ArrayList<>();
        String employeeNo = cell(cells, columns, EmployeeColumn.EMPLOYEE_NO);
        String fullName = cell(cells, columns, EmployeeColumn.FULL_NAME);
        String email = cell(cells, columns, EmployeeColumn.EMAIL);
        String phone = cell(cells, columns, EmployeeColumn.PHONE);
        String jobTitle = cell(cells, columns, EmployeeColumn.JOB_TITLE);
        String unitCode = cell(cells, columns, EmployeeColumn.UNIT_CODE);
        String roleText = cell(cells, columns, EmployeeColumn.MEMBER_ROLE);

        if (employeeNo == null) {
            errors.add("Sicil no boş.");
        } else if (employeeNo.length() > 32 || !EMPLOYEE_NO.matcher(employeeNo).matches()) {
            errors.add("Sicil no en fazla 32 karakter olmalı; harf, rakam, nokta, tire ve alt "
                    + "çizgi içerebilir.");
        } else {
            duplicate(employeeNos, employeeNo, rowNumber, "Sicil no", errors);
        }
        if (fullName == null) {
            errors.add("Ad soyad boş.");
        } else if (fullName.length() > 200) {
            errors.add("Ad soyad en fazla 200 karakter olabilir.");
        }
        if (email != null) {
            if (!validEmail(email)) {
                errors.add("E-posta geçersiz: " + email);
            } else {
                duplicate(emails, email.toLowerCase(Locale.ROOT), rowNumber, "E-posta", errors);
            }
        }
        if (phone != null && phone.length() > 32) {
            errors.add("Telefon en fazla 32 karakter olabilir.");
        }
        if (jobTitle != null && jobTitle.length() > 120) {
            errors.add("Unvan en fazla 120 karakter olabilir.");
        }
        MemberRole memberRole = null;
        if (unitCode != null) {
            memberRole = memberRole(roleText, errors);
        } else if (roleText != null) {
            errors.add("Birim rolü için birim kodu gerekli.");
        }
        return new EmployeeRow(rowNumber, employeeNo, fullName, email, phone, jobTitle, unitCode,
                memberRole, errors);
    }

    private static MemberRole memberRole(String text, List<String> errors) {
        String key = EmployeeColumn.normalize(text);
        return switch (key) {
            case "", "personel", "staff", "calisan" -> MemberRole.STAFF;
            case "sorumlu", "manager", "yonetici", "sef", "birimsorumlusu" -> MemberRole.MANAGER;
            default -> {
                errors.add("Birim rolü tanınmadı: " + text + ". Personel veya Sorumlu yazın.");
                yield null;
            }
        };
    }

    private static void duplicate(Map<String, Integer> seen, String key, int rowNumber,
            String label, List<String> errors) {
        Integer first = seen.putIfAbsent(key, rowNumber);
        if (first != null) {
            errors.add(label + " dosyada tekrar ediyor (ilk kez satır " + first + ").");
        }
    }

    private static String cell(List<String> cells, Map<EmployeeColumn, Integer> columns,
            EmployeeColumn column) {
        Integer index = columns.get(column);
        if (index == null || index >= cells.size() || cells.get(index) == null) {
            return null;
        }
        String value = cells.get(index).strip();
        return value.isEmpty() ? null : value;
    }
}
