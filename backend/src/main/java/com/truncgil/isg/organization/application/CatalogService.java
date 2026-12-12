package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.application.CatalogViews.CatalogArea;
import com.truncgil.isg.organization.application.CatalogViews.CatalogCategory;
import com.truncgil.isg.organization.application.CatalogViews.CatalogEquipment;
import com.truncgil.isg.organization.application.CatalogViews.CatalogSite;
import com.truncgil.isg.organization.application.CatalogViews.CatalogUnit;
import com.truncgil.isg.organization.domain.Category;
import com.truncgil.isg.organization.domain.CategoryRepository;
import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitRepository;
import com.truncgil.isg.shared.application.SearchPatterns;
import com.truncgil.isg.shared.domain.GeoJson;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.locationtech.jts.geom.MultiPolygon;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Sites, categories, equipment and units as reporters and OHS specialists see them: active
 * records only, so the forms never offer something the API would refuse.
 */
@Service
@Transactional(readOnly = true)
public class CatalogService {

    static final int MAX_EQUIPMENT = 20;

    private final SiteRepository sites;
    private final CategoryRepository categories;
    private final LocationRepository locations;
    private final EquipmentQueries equipment;
    private final UnitRepository units;

    CatalogService(SiteRepository sites, CategoryRepository categories,
            LocationRepository locations, EquipmentQueries equipment, UnitRepository units) {
        this.sites = sites;
        this.categories = categories;
        this.locations = locations;
        this.equipment = equipment;
        this.units = units;
    }

    public List<CatalogSite> sites() {
        return sites.findAllByOrderByCodeAsc().stream()
                .filter(Site::isActive)
                .map(CatalogService::site)
                .toList();
    }

    /** Active locations of active sites that have a drawn area, parents before children. */
    public List<CatalogArea> areas() {
        return sites.findAllByOrderByCodeAsc().stream()
                .filter(Site::isActive)
                .flatMap(site -> locations.findBySiteIdOrderByPathAsc(site.getId()).stream())
                .filter(l -> l.isActive() && l.getArea() != null)
                .map(l -> new CatalogArea(l.getId(), l.getSiteId(), l.getParentId(), l.getCode(),
                        l.getName(), l.getType(), l.depth(),
                        GeoJson.PolygonShape.of(l.getArea())))
                .toList();
    }

    public List<CatalogCategory> categories() {
        return categories.findAllByOrderByCodeAsc().stream()
                .filter(Category::isActive)
                .map(c -> new CatalogCategory(c.getId(), c.getParentId(), c.getCode(), c.getName(),
                        c.getDefaultUnitId(), c.getDefaultPriority()))
                .toList();
    }

    /** Active units, to send a work order to. */
    public List<CatalogUnit> units() {
        return units.findAllByOrderByCodeAsc().stream()
                .filter(Unit::isActive)
                .map(u -> new CatalogUnit(u.getId(), u.getParentId(), u.getCode(), u.getName(),
                        u.getType()))
                .toList();
    }

    /** At most 20 active pieces of equipment whose code or name contains the text. */
    public List<CatalogEquipment> equipment(String query) {
        List<Equipment> found = equipment.searchActive(SearchPatterns.contains(query),
                PageRequest.of(0, MAX_EQUIPMENT, Sort.by("name", "code"))).getContent();
        Map<UUID, String> names = locations.findAllByIdIn(
                        found.stream().map(Equipment::getLocationId).distinct().toList())
                .stream()
                .collect(Collectors.toMap(Location::getId, Location::getName));
        return found.stream()
                .map(e -> new CatalogEquipment(e.getId(), e.getCode(), e.getName(),
                        e.getLocationId(), names.get(e.getLocationId())))
                .toList();
    }

    private static CatalogSite site(Site site) {
        MultiPolygon boundary = site.getBoundary();
        return new CatalogSite(site.getId(), site.getCode(), site.getName(),
                boundary == null ? null : GeoJson.MultiPolygonShape.of(boundary),
                boundary == null ? null : GeoJson.Point.of(boundary.getCentroid()));
    }
}
