package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.shared.domain.GeoJson;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Resolves QR label texts to locations and equipment. Inactive records are not found. */
@Service
@Transactional(readOnly = true)
public class QrService {

    private final LocationRepository locations;
    private final EquipmentRepository equipment;

    QrService(LocationRepository locations, EquipmentRepository equipment) {
        this.locations = locations;
        this.equipment = equipment;
    }

    public QrResolution resolve(String code) {
        Optional<Equipment> item = equipment.findByQrCode(code).filter(Equipment::isActive);
        if (item.isPresent()) {
            Location location = activeLocation(item.get().getLocationId(), code);
            return resolution(QrResolution.Kind.EQUIPMENT, location, item.get());
        }
        Location location = locations.findByQrCode(code)
                .filter(Location::isActive)
                .orElseThrow(() -> new NotFoundException("QR code", code));
        return resolution(QrResolution.Kind.LOCATION, location, null);
    }

    private QrResolution resolution(QrResolution.Kind kind, Location location, Equipment item) {
        List<UUID> pathIds = location.pathIds();
        List<Location> lineage = locations.findAllByIdIn(pathIds).stream()
                .sorted(Comparator.comparingInt(l -> pathIds.indexOf(l.getId())))
                .toList();
        GeoJson.Point center = lineage.reversed().stream()
                .filter(l -> l.getArea() != null)
                .findFirst()
                .map(l -> GeoJson.Point.of(l.getArea().getCentroid()))
                .orElse(null);
        QrResolution.LocationRef locationRef = new QrResolution.LocationRef(location.getId(),
                location.getSiteId(), location.getCode(), location.getName(), location.getType(),
                lineage.stream().map(Location::getName).toList());
        QrResolution.EquipmentRef equipmentRef = item == null ? null
                : new QrResolution.EquipmentRef(item.getId(), item.getCode(), item.getName(),
                        item.getType(), item.getCriticality(), item.getUnitId());
        return new QrResolution(kind, locationRef, equipmentRef, center);
    }

    private Location activeLocation(UUID id, String code) {
        return locations.findById(id)
                .filter(Location::isActive)
                .orElseThrow(() -> new NotFoundException("QR code", code));
    }
}
