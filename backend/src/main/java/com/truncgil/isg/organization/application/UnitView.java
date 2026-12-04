package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitType;
import java.util.UUID;

public record UnitView(UUID id, UUID parentId, String code, String name, UnitType type,
        boolean active, Integer version) {

    static UnitView of(Unit unit) {
        return new UnitView(unit.getId(), unit.getParentId(), unit.getCode(), unit.getName(),
                unit.getType(), unit.isActive(), unit.getVersion());
    }
}
