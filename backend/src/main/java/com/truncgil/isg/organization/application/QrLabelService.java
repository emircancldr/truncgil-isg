package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * QR labels for chosen locations and equipment, 24 to an A4 page (implementation plan, section
 * 9.7). Each label shows the name, where it is and the code under the symbol.
 */
@Service
@Transactional(readOnly = true)
public class QrLabelService {

    static final int MAX_LABELS = 240;
    private static final String PATH_SEPARATOR = " › ";

    private final LocationRepository locations;
    private final EquipmentRepository equipment;
    private final QrLabelPrinter printer;
    private final String baseUrl;

    QrLabelService(LocationRepository locations, EquipmentRepository equipment,
            QrLabelPrinter printer, @Value("${isg.qr.base-url:}") String baseUrl) {
        this.locations = locations;
        this.equipment = equipment;
        this.printer = printer;
        this.baseUrl = baseUrl.strip().replaceAll("/+$", "");
    }

    /**
     * @throws BusinessRuleException {@code NO_LABELS} without ids, {@code TOO_MANY_LABELS}
     *     above 240 labels
     * @throws NotFoundException when an id is unknown
     */
    public byte[] print(Collection<UUID> locationIds, Collection<UUID> equipmentIds) {
        Set<UUID> locationSet = new LinkedHashSet<>(locationIds);
        Set<UUID> equipmentSet = new LinkedHashSet<>(equipmentIds);
        int count = locationSet.size() + equipmentSet.size();
        if (count == 0) {
            throw new BusinessRuleException("NO_LABELS", "Choose locations or equipment.");
        }
        if (count > MAX_LABELS) {
            throw new BusinessRuleException("TOO_MANY_LABELS",
                    "At most 240 labels can be printed at once.");
        }
        List<Location> chosen = load(locationSet, locations::findAllByIdIn, Location::getId,
                "Location");
        List<Equipment> items = load(equipmentSet, equipment::findAllByIdIn, Equipment::getId,
                "Equipment");
        Map<UUID, Location> places = lineage(chosen, items);
        List<QrLabel> labels = new ArrayList<>();
        chosen.stream().filter(l -> l.getQrCode() != null).forEach(l -> labels.add(label(
                l.getQrCode(), l.getName(), path(l, places, false))));
        items.stream().filter(e -> e.getQrCode() != null).forEach(e -> labels.add(label(
                e.getQrCode(), e.getName(), path(places.get(e.getLocationId()), places, true))));
        return printer.print(labels);
    }

    private QrLabel label(String code, String title, String subtitle) {
        String payload = baseUrl.isEmpty() ? code : baseUrl + "/" + code;
        return new QrLabel(code, payload, title, subtitle);
    }

    /** The chosen locations, the locations of the equipment and all their ancestors. */
    private Map<UUID, Location> lineage(List<Location> chosen, List<Equipment> items) {
        Set<UUID> direct = new HashSet<>();
        chosen.forEach(l -> direct.add(l.getId()));
        items.forEach(e -> direct.add(e.getLocationId()));
        Set<UUID> all = new HashSet<>(direct);
        locations.findAllByIdIn(direct).forEach(l -> all.addAll(l.pathIds()));
        return locations.findAllByIdIn(all).stream()
                .collect(Collectors.toMap(Location::getId, Function.identity()));
    }

    /**
     * Names from the root down: up to the location itself under equipment, or up to its parent
     * under a location, whose own name is already the title. Null when nothing is left.
     */
    private static String path(Location location, Map<UUID, Location> places,
            boolean includeSelf) {
        if (location == null) {
            return null;
        }
        List<UUID> ids = location.pathIds();
        String names = ids.subList(0, includeSelf ? ids.size() : ids.size() - 1).stream()
                .map(places::get)
                .filter(Objects::nonNull)
                .map(Location::getName)
                .collect(Collectors.joining(PATH_SEPARATOR));
        return names.isEmpty() ? null : names;
    }

    /** Loads the records in the order of the ids; an unknown id answers 404. */
    private static <T> List<T> load(Set<UUID> ids,
            Function<Collection<UUID>, List<T>> finder, Function<T, UUID> id, String kind) {
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<UUID, T> found = finder.apply(ids).stream()
                .collect(Collectors.toMap(id, Function.identity()));
        ids.stream().filter(i -> !found.containsKey(i)).findFirst().ifPresent(missing -> {
            throw new NotFoundException(kind, missing);
        });
        return ids.stream().map(found::get).toList();
    }
}
