package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.application.EquipmentCommands.CreateEquipment;
import com.truncgil.isg.organization.application.EquipmentCommands.UpdateEquipment;
import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.organization.domain.QrCodes;
import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitRepository;
import com.truncgil.isg.shared.application.SearchPatterns;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class EquipmentAdminService {

    private final EquipmentRepository equipment;
    private final EquipmentQueries queries;
    private final LocationRepository locations;
    private final UnitRepository units;

    EquipmentAdminService(EquipmentRepository equipment, EquipmentQueries queries,
            LocationRepository locations, UnitRepository units) {
        this.equipment = equipment;
        this.queries = queries;
        this.locations = locations;
        this.units = units;
    }

    @Transactional(readOnly = true)
    public Page<EquipmentView> search(UUID locationId, String query, Pageable pageable) {
        return queries.search(locationId, SearchPatterns.contains(query), pageable)
                .map(EquipmentView::of);
    }

    @Transactional(readOnly = true)
    public EquipmentView get(UUID id) {
        return EquipmentView.of(load(id));
    }

    public EquipmentView create(CreateEquipment command) {
        if (equipment.findByCode(command.code()).isPresent()) {
            throw new ConflictException("CODE_ALREADY_USED",
                    "Equipment code " + command.code() + " is already used.");
        }
        Location location = activeLocation(command.locationId());
        Equipment item = new Equipment(location, command.code(), command.name());
        item.classify(command.type(), command.criticality());
        item.maintainedBy(activeUnit(command.unitId()));
        item.assignQrCode(QrCodes.newCode(QrCodes.EQUIPMENT_PREFIX));
        return EquipmentView.of(equipment.saveAndFlush(item));
    }

    public EquipmentView update(UUID id, int version, UpdateEquipment command) {
        Equipment item = load(id);
        item.checkVersion(version);
        item.rename(command.name());
        item.classify(command.type(), command.criticality());
        item.maintainedBy(activeUnit(command.unitId()));
        return EquipmentView.of(equipment.saveAndFlush(item));
    }

    public EquipmentView deactivate(UUID id, int version) {
        Equipment item = load(id);
        item.checkVersion(version);
        item.deactivate();
        return EquipmentView.of(equipment.saveAndFlush(item));
    }

    /** Equipment comes back only to an active location; activate the location first. */
    public EquipmentView activate(UUID id, int version) {
        Equipment item = load(id);
        item.checkVersion(version);
        activeLocation(item.getLocationId());
        item.activate();
        return EquipmentView.of(equipment.saveAndFlush(item));
    }

    private Location activeLocation(UUID locationId) {
        return locations.findById(locationId)
                .filter(Location::isActive)
                .orElseThrow(() -> new BusinessRuleException("INVALID_LOCATION",
                        "The location must be an active location."));
    }

    private Unit activeUnit(UUID unitId) {
        if (unitId == null) {
            return null;
        }
        return units.findById(unitId)
                .filter(Unit::isActive)
                .orElseThrow(() -> new BusinessRuleException("INVALID_UNIT",
                        "The maintaining unit must be an active unit."));
    }

    private Equipment load(UUID id) {
        return equipment.findById(id).orElseThrow(() -> new NotFoundException("Equipment", id));
    }
}
