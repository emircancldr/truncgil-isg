package com.truncgil.isg.organization.api;

import static org.hamcrest.Matchers.closeTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.organization.domain.Category;
import com.truncgil.isg.organization.domain.CategoryRepository;
import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.organization.domain.LocationType;
import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import com.truncgil.isg.shared.domain.GeoJson;
import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.testsupport.ApiTestSupport;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.user.domain.AppUser;
import java.util.List;
import java.util.Locale;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.locationtech.jts.geom.Polygon;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class CatalogIntegrationTest extends ApiTestSupport {

    @Autowired private SiteRepository sites;
    @Autowired private CategoryRepository categories;
    @Autowired private LocationRepository locations;
    @Autowired private EquipmentRepository equipment;

    private AppUser employee;
    private Site site;
    private Location hall;
    private String token;

    @BeforeEach
    void setUp() {
        employee = createUser("EMPLOYEE");
        token = unique("x").toLowerCase(Locale.ROOT);
        site = new Site(unique("S"), "Katalog Tesisi");
        site.defineBoundary(new GeoJson.MultiPolygonShape("MultiPolygon", List.of(List.of(List.of(
                List.of(30.0, 40.0), List.of(30.004, 40.0), List.of(30.004, 40.002),
                List.of(30.0, 40.002), List.of(30.0, 40.0))))).toJts());
        sites.save(site);
        Site closed = new Site(unique("S"), "Kapalı Tesis");
        closed.deactivate();
        sites.save(closed);

        Category electric = new Category(unique("C"), "Elektrik " + token);
        electric.routeTo(createUnit(), Priority.P2);
        categories.save(electric);
        Category retired = new Category(unique("C"), "Eski " + token);
        retired.deactivate();
        categories.save(retired);
        categories.save(electric.subCategory(unique("C"), "Açık kablo " + token));

        hall = locations.save(Location.root(site, unique("L"), "Pres Holü",
                LocationType.BUILDING));
        equipment.save(new Equipment(hall, unique("EQ"), "Pres " + token));
        Equipment scrapped = new Equipment(hall, unique("EQ"), "Hurda pres " + token);
        scrapped.deactivate();
        equipment.save(scrapped);
    }

    @Test
    void sitesComeWithBoundaryAndCentreAndOnlyWhenActive() throws Exception {
        String own = "$[?(@.id == '%s')]".formatted(site.getId());
        mvc.perform(get("/api/v1/catalog/sites").with(as(employee)))
                .andExpect(status().isOk())
                .andExpect(jsonPath(own + ".boundary.type").value(hasItem("MultiPolygon")))
                .andExpect(jsonPath(own + ".center.coordinates[0]")
                        .value(hasItem(closeTo(30.002, 1e-9))))
                .andExpect(jsonPath("$[*].name").value(not(hasItem("Kapalı Tesis"))));
    }

    @Test
    void categoriesKeepTheTreeAndSkipRetiredOnes() throws Exception {
        String electric = "$[?(@.name == 'Elektrik %s')]".formatted(token);
        mvc.perform(get("/api/v1/catalog/categories").with(as(employee)))
                .andExpect(status().isOk())
                .andExpect(jsonPath(electric + ".defaultPriority").value(hasItem("P2")))
                .andExpect(jsonPath("$[*].name").value(hasItem("Elektrik " + token)))
                .andExpect(jsonPath("$[*].name").value(hasItem("Açık kablo " + token)))
                .andExpect(jsonPath("$[*].name").value(not(hasItem("Eski " + token))));
    }

    @Test
    void equipmentSearchFindsActiveEquipmentWithItsLocation() throws Exception {
        mvc.perform(get("/api/v1/catalog/equipment").param("q", token.toUpperCase(Locale.ROOT)).with(as(employee)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Pres " + token))
                .andExpect(jsonPath("$[0].locationName").value("Pres Holü"));
    }

    @Test
    void areasListDrawnActiveLocationsWithTheirDepth() throws Exception {
        Location press = hall.child(unique("L"), "Pres Hattı " + token, LocationType.LINE);
        press.defineArea(square(30.001));
        locations.save(press);
        Location closed = hall.child(unique("L"), "Kapalı Hat " + token, LocationType.LINE);
        closed.defineArea(square(30.002));
        closed.deactivate();
        locations.save(closed);

        String line = "$[?(@.id == '%s')]".formatted(press.getId());
        mvc.perform(get("/api/v1/catalog/areas").with(as(employee)))
                .andExpect(status().isOk())
                .andExpect(jsonPath(line + ".parentId").value(hasItem(hall.getId().toString())))
                .andExpect(jsonPath(line + ".type").value(hasItem("LINE")))
                .andExpect(jsonPath(line + ".depth").value(hasItem(2)))
                .andExpect(jsonPath(line + ".area.type").value(hasItem("Polygon")))
                .andExpect(jsonPath("$[*].id").value(not(hasItem(closed.getId().toString()))))
                .andExpect(jsonPath("$[*].id").value(not(hasItem(hall.getId().toString()))));
    }

    @Test
    void readersOfAllAnalyticsListUnitsToFilterBy() throws Exception {
        mvc.perform(get("/api/v1/catalog/units").with(as(createUser("EXECUTIVE"))))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/catalog/units").with(as(createUser("UNIT_MANAGER"))))
                .andExpect(status().isForbidden());
    }

    private static Polygon square(double west) {
        return new GeoJson.PolygonShape("Polygon", List.of(List.of(List.of(west, 40.0005),
                List.of(west + 0.0005, 40.0005), List.of(west + 0.0005, 40.001),
                List.of(west, 40.001), List.of(west, 40.0005)))).toJts();
    }

    @Test
    void onlyReportersMayReadTheCatalog() throws Exception {
        mvc.perform(get("/api/v1/catalog/sites")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/catalog/sites").with(as(createUser())))
                .andExpect(status().isForbidden());
    }
}
