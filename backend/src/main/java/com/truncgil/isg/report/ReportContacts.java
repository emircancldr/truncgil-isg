package com.truncgil.isg.report;

import java.util.Optional;
import java.util.UUID;

/** Who is behind a report, for modules that tell people about it. */
public interface ReportContacts {

    Optional<Contact> find(UUID reportId);

    /** The report number and the employee who sent it. */
    record Contact(UUID reportId, String reportNo, UUID reporterId) {
    }
}
