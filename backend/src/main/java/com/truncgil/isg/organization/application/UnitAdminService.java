package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.application.UnitCommands.CreateUnit;
import com.truncgil.isg.organization.application.UnitCommands.RenameUnit;
import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitRepository;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class UnitAdminService {

    private final UnitRepository units;

    UnitAdminService(UnitRepository units) {
        this.units = units;
    }

    @Transactional(readOnly = true)
    public List<UnitView> list() {
        return units.findAllByOrderByCodeAsc().stream().map(UnitView::of).toList();
    }

    @Transactional(readOnly = true)
    public UnitView get(UUID id) {
        return UnitView.of(load(id));
    }

    public UnitView create(CreateUnit command) {
        if (units.findByCode(command.code()).isPresent()) {
            throw new ConflictException("CODE_ALREADY_USED",
                    "Unit code " + command.code() + " is already used.");
        }
        Unit unit = command.parentId() == null
                ? new Unit(command.code(), command.name(), command.type())
                : activeParent(command.parentId())
                        .subUnit(command.code(), command.name(), command.type());
        return UnitView.of(units.saveAndFlush(unit));
    }

    public UnitView rename(UUID id, int version, RenameUnit command) {
        Unit unit = load(id);
        unit.checkVersion(version);
        unit.rename(command.name());
        return UnitView.of(units.saveAndFlush(unit));
    }

    /** A unit with active sub units stays active; deactivate the sub units first. */
    public UnitView deactivate(UUID id, int version) {
        Unit unit = load(id);
        unit.checkVersion(version);
        if (units.existsByParentIdAndActiveTrue(id)) {
            throw new BusinessRuleException("UNIT_HAS_ACTIVE_CHILDREN",
                    "Deactivate the sub units first.");
        }
        unit.deactivate();
        return UnitView.of(units.saveAndFlush(unit));
    }

    /** A sub unit comes back only under an active parent; activate the parent first. */
    public UnitView activate(UUID id, int version) {
        Unit unit = load(id);
        unit.checkVersion(version);
        if (unit.getParentId() != null) {
            activeParent(unit.getParentId());
        }
        unit.activate();
        return UnitView.of(units.saveAndFlush(unit));
    }

    private Unit activeParent(UUID parentId) {
        Unit parent = load(parentId);
        if (!parent.isActive()) {
            throw new BusinessRuleException("PARENT_INACTIVE", "The parent unit is not active.");
        }
        return parent;
    }

    private Unit load(UUID id) {
        return units.findById(id).orElseThrow(() -> new NotFoundException("Unit", id));
    }
}
