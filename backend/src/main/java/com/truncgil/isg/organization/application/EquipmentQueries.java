package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.Equipment;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/** Paged equipment search. Implemented by the JPA repository. */
public interface EquipmentQueries {

    /**
     * @param locationId only equipment of this location, or all when null
     * @param pattern lower case {@code LIKE} pattern matched against code and name
     */
    Page<Equipment> search(UUID locationId, String pattern, Pageable pageable);

    /** Active equipment only, for the report form. Same pattern rules as {@link #search}. */
    Page<Equipment> searchActive(String pattern, Pageable pageable);
}
