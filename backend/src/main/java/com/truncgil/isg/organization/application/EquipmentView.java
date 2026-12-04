package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.Criticality;
import com.truncgil.isg.organization.domain.Equipment;
import java.util.UUID;

public record EquipmentView(UUID id, UUID locationId, UUID unitId, String code, String qrCode,
        String name, String type, Criticality criticality, boolean active, Integer version) {

    static EquipmentView of(Equipment equipment) {
        return new EquipmentView(equipment.getId(), equipment.getLocationId(),
                equipment.getUnitId(), equipment.getCode(), equipment.getQrCode(),
                equipment.getName(), equipment.getType(), equipment.getCriticality(),
                equipment.isActive(), equipment.getVersion());
    }
}
