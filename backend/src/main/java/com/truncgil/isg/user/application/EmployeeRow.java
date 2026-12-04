package com.truncgil.isg.user.application;

import com.truncgil.isg.user.domain.MemberRole;
import java.util.List;

/**
 * One data row of the import file after format checks.
 *
 * @param rowNumber row number as shown in Excel (the header is row 1)
 * @param errors problems found; the row is imported only when empty
 */
record EmployeeRow(int rowNumber, String employeeNo, String fullName, String email,
        String phone, String jobTitle, String unitCode, MemberRole memberRole,
        List<String> errors) {

    boolean valid() {
        return errors.isEmpty();
    }
}
