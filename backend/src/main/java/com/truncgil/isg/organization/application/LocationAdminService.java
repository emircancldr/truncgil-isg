package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.application.LocationCommands.CreateLocation;
import com.truncgil.isg.organization.application.LocationCommands.UpdateLocation;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.organization.domain.QrCodes;
import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class LocationAdminService {

    private final LocationRepository locations;
    private final SiteRepository sites;
    private final EquipmentRepository equipment;

    LocationAdminService(LocationRepository locations, SiteRepository sites,
            EquipmentRepository equipment) {
        this.locations = locations;
        this.sites = sites;
        this.equipment = equipment;
    }

    /** The location tree of a site as a flat list, parents before their children. */
    @Transactional(readOnly = true)
    public List<LocationView> tree(UUID siteId) {
        return locations.findBySiteIdOrderByPathAsc(siteId).stream()
                .map(LocationView::of).toList();
    }

    @Transactional(readOnly = true)
    public LocationView get(UUID id) {
        return LocationView.of(load(id));
    }

    public LocationView create(CreateLocation command) {
        Site site = sites.findById(command.siteId())
                .filter(Site::isActive)
                .orElseThrow(() -> new NotFoundException("Site", command.siteId()));
        if (locations.existsBySiteIdAndCode(site.getId(), command.code())) {
            throw new ConflictException("CODE_ALREADY_USED",
                    "Location code " + command.code() + " is already used in this site.");
        }
        Location location = command.parentId() == null
                ? Location.root(site, command.code(), command.name(), command.type())
                : parent(command.parentId(), site)
                        .child(command.code(), command.name(), command.type());
        location.assignQrCode(QrCodes.newCode(QrCodes.LOCATION_PREFIX));
        if (command.area() != null) {
            location.defineArea(command.area().toJts());
        }
        return LocationView.of(locations.saveAndFlush(location));
    }

    public LocationView update(UUID id, int version, UpdateLocation command) {
        Location location = load(id);
        location.checkVersion(version);
        location.rename(command.name());
        location.changeType(command.type());
        location.defineArea(command.area() == null ? null : command.area().toJts());
        return LocationView.of(locations.saveAndFlush(location));
    }

    /** Only a location without active sub locations and equipment can be deactivated. */
    public LocationView deactivate(UUID id, int version) {
        Location location = load(id);
        location.checkVersion(version);
        if (locations.existsByParentIdAndActiveTrue(id)
                || equipment.existsByLocationIdAndActiveTrue(id)) {
            throw new BusinessRuleException("LOCATION_IN_USE",
                    "Deactivate the sub locations and equipment of this location first.");
        }
        location.deactivate();
        return LocationView.of(locations.saveAndFlush(location));
    }

    /** A sub location comes back only under an active parent; activate the parent first. */
    public LocationView activate(UUID id, int version) {
        Location location = load(id);
        location.checkVersion(version);
        if (location.getParentId() != null && !load(location.getParentId()).isActive()) {
            throw new BusinessRuleException("PARENT_INACTIVE",
                    "The parent location is not active.");
        }
        location.activate();
        return LocationView.of(locations.saveAndFlush(location));
    }

    private Location parent(UUID parentId, Site site) {
        Location parent = load(parentId);
        if (!parent.getSiteId().equals(site.getId()) || !parent.isActive()) {
            throw new BusinessRuleException("INVALID_PARENT",
                    "The parent must be an active location of the same site.");
        }
        return parent;
    }

    private Location load(UUID id) {
        return locations.findById(id).orElseThrow(() -> new NotFoundException("Location", id));
    }
}
