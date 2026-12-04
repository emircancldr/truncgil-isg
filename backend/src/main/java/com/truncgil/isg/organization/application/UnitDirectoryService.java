package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.UnitDirectory;
import com.truncgil.isg.organization.UnitRef;
import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitRepository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class UnitDirectoryService implements UnitDirectory {

    private final UnitRepository units;

    UnitDirectoryService(UnitRepository units) {
        this.units = units;
    }

    @Override
    public Optional<UnitRef> findById(UUID id) {
        return units.findById(id).map(UnitDirectoryService::ref);
    }

    @Override
    public Optional<UnitRef> findByCode(String code) {
        return units.findByCode(code).map(UnitDirectoryService::ref);
    }

    private static UnitRef ref(Unit unit) {
        return new UnitRef(unit.getId(), unit.getCode(), unit.getName(), unit.isActive());
    }
}
