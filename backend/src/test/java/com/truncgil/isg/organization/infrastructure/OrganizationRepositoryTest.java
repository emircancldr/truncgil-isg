package com.truncgil.isg.organization.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.truncgil.isg.organization.domain.Category;
import com.truncgil.isg.organization.domain.CategoryRepository;
import com.truncgil.isg.organization.domain.Criticality;
import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.organization.domain.LocationType;
import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitRepository;
import com.truncgil.isg.organization.domain.UnitType;
import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.testsupport.RepositoryTest;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceException;
import org.junit.jupiter.api.Test;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Polygon;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.beans.factory.annotation.Autowired;

@RepositoryTest
class OrganizationRepositoryTest {

    @Autowired private SiteRepository sites;
    @Autowired private LocationRepository locations;
    @Autowired private UnitRepository units;
    @Autowired private CategoryRepository categories;
    @Autowired private EquipmentRepository equipment;
    @Autowired private EntityManager entityManager;

    private final GeometryFactory geometry = new GeometryFactory(new PrecisionModel(), 4326);

    @Test
    void findsWholeSubtreeWithOneLtreeQuery() {
        Site site = sites.save(new Site("IST-01", "İstanbul Fabrikası"));
        Location building = locations.save(Location.root(site, "B1", "Ana Bina", LocationType.BUILDING));
        Location floor = locations.save(building.child("B1-K1", "1. Kat", LocationType.FLOOR));
        Location room = locations.save(floor.child("B1-K1-01", "Pano Odası", LocationType.ROOM));
        locations.save(Location.root(site, "B2", "Depo", LocationType.BUILDING));
        flushAndClear();

        assertThat(locations.findSubtree(building.getPath()))
                .extracting(Location::getId)
                .containsExactly(building.getId(), floor.getId(), room.getId());
        assertThat(locations.findSubtree(floor.getPath()))
                .extracting(Location::getCode)
                .containsExactly("B1-K1", "B1-K1-01");
    }

    @Test
    void storesAreaAndResolvesQrCode() {
        Site site = sites.save(new Site("IST-01", "İstanbul Fabrikası"));
        Location zone = Location.root(site, "Z1", "Kimyasal Depo", LocationType.ZONE);
        zone.assignQrCode("LOC-Z1");
        zone.defineArea(square(29.0, 41.0));
        locations.save(zone);
        flushAndClear();

        Location found = locations.findByQrCode("LOC-Z1").orElseThrow();
        assertThat(found.getArea().getSRID()).isEqualTo(4326);
        assertThat(found.getArea().getNumPoints()).isEqualTo(5);
        assertThat(found.getCreatedAt()).isNotNull();
        assertThat(found.getVersion()).isZero();
    }

    @Test
    void rejectsDuplicateQrCode() {
        Site site = sites.save(new Site("IST-01", "İstanbul Fabrikası"));
        Location first = Location.root(site, "Z1", "Bölge 1", LocationType.ZONE);
        first.assignQrCode("LOC-DUP");
        Location second = Location.root(site, "Z2", "Bölge 2", LocationType.ZONE);
        second.assignQrCode("LOC-DUP");
        locations.save(first);
        locations.save(second);

        assertThatThrownBy(entityManager::flush).isInstanceOf(PersistenceException.class);
    }

    @Test
    void keepsUnitHierarchyCategoryRoutingAndEquipment() {
        Unit maintenance = units.save(new Unit("BAKIM", "Bakım Müdürlüğü", UnitType.DEPARTMENT));
        Unit electrical = units.save(maintenance.subUnit("ELEK", "Elektrik Bakım", UnitType.UNIT));
        Category category = new Category("ELEKTRIK", "Elektrik Tehlikesi");
        category.routeTo(electrical, Priority.P1);
        categories.save(category);
        Site site = sites.save(new Site("IST-01", "İstanbul Fabrikası"));
        Location building = locations.save(Location.root(site, "B1", "Ana Bina", LocationType.BUILDING));
        Equipment panel = new Equipment(building, "PANO-01", "Ana Dağıtım Panosu");
        panel.maintainedBy(electrical);
        panel.classify("Elektrik Panosu", Criticality.CRITICAL);
        panel.assignQrCode("EQP-PANO-01");
        equipment.save(panel);
        flushAndClear();

        assertThat(units.findByParentId(maintenance.getId())).extracting(Unit::getCode).containsExactly("ELEK");
        Category loaded = categories.findByCode("ELEKTRIK").orElseThrow();
        assertThat(loaded.getDefaultUnitId()).isEqualTo(electrical.getId());
        assertThat(loaded.getDefaultPriority()).isEqualTo(Priority.P1);
        assertThat(equipment.findByLocationId(building.getId())).singleElement()
                .satisfies(e -> assertThat(e.getCriticality()).isEqualTo(Criticality.CRITICAL));
        assertThat(equipment.findByQrCode("EQP-PANO-01")).isPresent();
    }

    private Polygon square(double lon, double lat) {
        double d = 0.001;
        return geometry.createPolygon(new Coordinate[] {
            new Coordinate(lon, lat), new Coordinate(lon + d, lat), new Coordinate(lon + d, lat + d),
            new Coordinate(lon, lat + d), new Coordinate(lon, lat)
        });
    }

    private void flushAndClear() {
        entityManager.flush();
        entityManager.clear();
    }
}
