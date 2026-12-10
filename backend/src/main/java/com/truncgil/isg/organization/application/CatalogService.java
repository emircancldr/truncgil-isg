package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.application.CatalogViews.CatalogCategory;
import com.truncgil.isg.organization.application.CatalogViews.CatalogEquipment;
import com.truncgil.isg.organization.application.CatalogViews.CatalogSite;
import com.truncgil.isg.organization.domain.Category;
import com.truncgil.isg.organization.domain.CategoryRepository;
import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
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
 * Sites, categories and equipment as every reporter sees them: active records only, so the
 * report form never offers something the API would refuse.
 */
@Service
@Transactional(readOnly = true)
public class CatalogService {

    static final int MAX_EQUIPMENT = 20;

    private final SiteRepository sites;
    private final CategoryRepository categories;
    private final LocationRepository locations;
    private final EquipmentQueries equipment;

    CatalogService(SiteRepository sites, CategoryRepository categories,
            LocationRepository locations, EquipmentQueries equipment) {
        this.sites = sites;
        this.categories = categories;
        this.locations = locations;
        this.equipment = equipment;
    }

    public List<CatalogSite> sites() {
        return sites.findAllByOrderByCodeAsc().stream()
                .filter(Site::isActive)
                .map(CatalogService::site)
                .toList();
    }

    public List<CatalogCategory> categories() {
        return categories.findAllByOrderByCodeAsc().stream()
                .filter(Category::isActive)
                .map(c -> new CatalogCategory(c.getId(), c.getParentId(), c.getCode(), c.getName()))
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
