package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.Category;
import com.truncgil.isg.shared.domain.Priority;
import java.util.UUID;

public record CategoryView(UUID id, UUID parentId, String code, String name, UUID defaultUnitId,
        Priority defaultPriority, boolean active, Integer version) {

    static CategoryView of(Category category) {
        return new CategoryView(category.getId(), category.getParentId(), category.getCode(),
                category.getName(), category.getDefaultUnitId(), category.getDefaultPriority(),
                category.isActive(), category.getVersion());
    }
}
