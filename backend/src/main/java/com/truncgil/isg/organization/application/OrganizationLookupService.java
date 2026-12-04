package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.OrganizationLookup;
import com.truncgil.isg.organization.domain.Category;
import com.truncgil.isg.organization.domain.CategoryRepository;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class OrganizationLookupService implements OrganizationLookup {

    private final SiteRepository sites;
    private final LocationRepository locations;
    private final EquipmentRepository equipment;
    private final CategoryRepository categories;

    OrganizationLookupService(SiteRepository sites, LocationRepository locations,
            EquipmentRepository equipment, CategoryRepository categories) {
        this.sites = sites;
        this.locations = locations;
        this.equipment = equipment;
        this.categories = categories;
    }

    @Override
    public Optional<UUID> siteContaining(double longitude, double latitude) {
        return sites.findContaining(longitude, latitude);
    }

    @Override
    public boolean isActiveSite(UUID siteId) {
        return sites.findById(siteId).map(Site::isActive).orElse(false);
    }

    @Override
    public Optional<UUID> locationContaining(UUID siteId, double longitude, double latitude) {
        return locations.findDeepestContaining(siteId, longitude, latitude);
    }

    @Override
    public Optional<PlaceRef> location(UUID locationId) {
        return locations.findById(locationId)
                .map(l -> new PlaceRef(l.getId(), l.getSiteId(), l.getName(), l.isActive()));
    }

    @Override
    public Optional<EquipmentRef> equipment(UUID equipmentId) {
        return equipment.findById(equipmentId).map(e ->
                new EquipmentRef(e.getId(), e.getLocationId(), e.getName(), e.isActive()));
    }

    @Override
    public boolean isActiveCategory(UUID categoryId) {
        return categories.findById(categoryId).map(Category::isActive).orElse(false);
    }
}
