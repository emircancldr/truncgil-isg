package com.truncgil.isg.organization.api;

import static org.hamcrest.Matchers.closeTo;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.organization.domain.LocationType;
import com.truncgil.isg.organization.domain.QrCodes;
import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import com.truncgil.isg.shared.domain.GeoJson;
import com.truncgil.isg.testsupport.ApiTestSupport;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.user.domain.AppUser;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class QrIntegrationTest extends ApiTestSupport {

    @Autowired private SiteRepository sites;
    @Autowired private LocationRepository locations;
    @Autowired private EquipmentRepository equipment;

    private AppUser employee;
    private Location room;
    private Equipment compressor;

    @BeforeEach
    void setUp() {
        employee = createUser("EMPLOYEE");
        Site site = sites.save(new Site(unique("S"), "Tesis"));
        Location building = Location.root(site, "B1", "Ana Bina", LocationType.BUILDING);
        building.defineArea(new GeoJson.PolygonShape("Polygon", List.of(List.of(
                List.of(29.0, 41.0), List.of(29.002, 41.0), List.of(29.002, 41.002),
                List.of(29.0, 41.002), List.of(29.0, 41.0)))).toJts());
        locations.save(building);
        room = building.child("B1-01", "Kompresör Odası", LocationType.ROOM);
        room.assignQrCode(QrCodes.newCode(QrCodes.LOCATION_PREFIX));
        locations.save(room);
        compressor = new Equipment(room, unique("EQ"), "Kompresör 3");
        compressor.assignQrCode(QrCodes.newCode(QrCodes.EQUIPMENT_PREFIX));
        equipment.save(compressor);
    }

    @Test
    void equipmentQrFillsLocationEquipmentAndMapCentre() throws Exception {
        mvc.perform(get("/api/v1/qr/" + compressor.getQrCode()).with(as(employee)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kind").value("EQUIPMENT"))
                .andExpect(jsonPath("$.equipment.name").value("Kompresör 3"))
                .andExpect(jsonPath("$.location.id").value(room.getId().toString()))
                .andExpect(jsonPath("$.location.breadcrumb")
                        .value(contains("Ana Bina", "Kompresör Odası")))
                .andExpect(jsonPath("$.center.coordinates[0]").value(closeTo(29.001, 1e-9)))
                .andExpect(jsonPath("$.center.coordinates[1]").value(closeTo(41.001, 1e-9)));
    }

    @Test
    void locationQrHasNoEquipment() throws Exception {
        mvc.perform(get("/api/v1/qr/" + room.getQrCode()).with(as(employee)))
                .andExpect(jsonPath("$.kind").value("LOCATION"))
                .andExpect(jsonPath("$.equipment").doesNotExist());
    }

    @Test
    void unknownAndDeactivatedCodesAreNotFound() throws Exception {
        compressor.deactivate();
        equipment.save(compressor);

        mvc.perform(get("/api/v1/qr/" + compressor.getQrCode()).with(as(employee)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/qr/E-NOTEXIST22").with(as(employee)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/qr/" + room.getQrCode())).andExpect(status().isUnauthorized());
    }
}
