package com.truncgil.isg.workorder;

import java.util.Optional;
import java.util.UUID;

/** The people around a work order, for modules that tell them about it. */
public interface WorkOrderContacts {

    Optional<Contact> find(UUID workOrderId);

    /**
     * @param assigneeId the staff member doing the work, or null before assignment
     * @param openedBy the OHS specialist who opened the work order
     */
    record Contact(UUID workOrderId, String woNo, UUID unitId, UUID assigneeId, UUID openedBy) {
    }
}
