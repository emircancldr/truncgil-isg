package com.truncgil.isg.report.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.organization.domain.LocationType;
import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import com.truncgil.isg.report.ReportSubmitted;
import com.truncgil.isg.shared.domain.GeoJson;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.MediaTestSupport;
import com.truncgil.isg.testsupport.TestSites;
import com.truncgil.isg.user.domain.AppUser;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
@RecordApplicationEvents
class ReportIntegrationTest extends MediaTestSupport {

    @Autowired private SiteRepository sites;
    @Autowired private LocationRepository locations;
    @Autowired private EquipmentRepository equipment;
    @Autowired private JdbcClient jdbc;
    @Autowired private ApplicationEvents events;

    private AppUser employee;
    private Site site;
    private Location building;
    private Location room;
    private double baseLon;

    /** Each test gets its own site far from the others: a 1 km square with a building and room. */
    @BeforeEach
    void setUp() {
        employee = createUser("EMPLOYEE");
        baseLon = TestSites.nextLongitude();
        site = new Site(unique("S"), "Tesis");
        site.defineBoundary(new GeoJson.MultiPolygonShape("MultiPolygon",
                List.of(List.of(square(0, 0, 0.01)))).toJts());
        sites.save(site);
        building = Location.root(site, "B1", "Ana Bina", LocationType.BUILDING);
        building.defineArea(polygon(0.002, 0.002, 0.004));
        locations.save(building);
        room = building.child("B1-01", "Pano Odası", LocationType.ROOM);
        room.defineArea(polygon(0.003, 0.003, 0.001));
        locations.save(room);
    }

    @Test
    void reportGetsANumberTheDeepestAreaAndItsPhoto() throws Exception {
        UUID photo = uploadPhoto(employee);

        submit(UUID.randomUUID(), "FAULT", 0.0035, 0.0035, List.of(photo))
                .andExpect(status().isCreated())
                .andExpect(header().string("Idempotent-Replayed", "false"))
                .andExpect(jsonPath("$.reportNo").value(matchesPattern("BLD-\\d{4}-\\d{6}")))
                .andExpect(jsonPath("$.status").value("SUBMITTED"))
                .andExpect(jsonPath("$.siteId").value(site.getId().toString()))
                .andExpect(jsonPath("$.locationId").value(room.getId().toString()))
                .andExpect(jsonPath("$.attachments[0].kind").value("PHOTO"))
                .andExpect(jsonPath("$.attachments[0].url").isNotEmpty());

        assertThat(events.stream(ReportSubmitted.class))
                .singleElement()
                .satisfies(e -> assertThat(e.locationId()).isEqualTo(room.getId()));
    }

    @Test
    void resendingWithTheSameKeyReturnsTheFirstReport() throws Exception {
        UUID key = UUID.randomUUID();
        String first = read(submit(key, "NEAR_MISS", 0.005, 0.005, List.of()).andReturn(), "$.id");

        submit(key, "NEAR_MISS", 0.005, 0.005, List.of())
                .andExpect(status().isCreated())
                .andExpect(header().string("Idempotent-Replayed", "true"))
                .andExpect(jsonPath("$.id").value(first));

        submitAs(createUser("EMPLOYEE"), key, "NEAR_MISS", 0.005, 0.005, List.of())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_REUSED"));
    }

    @Test
    void simultaneousRequestsWithOneKeyCreateOneReport() throws Exception {
        UUID key = UUID.randomUUID();
        Callable<String> send = () -> read(submit(key, "UNSAFE_ACT", 0.005, 0.005, List.of())
                .andExpect(status().isCreated()).andReturn(), "$.id");
        ExecutorService pool = Executors.newFixedThreadPool(4);
        try {
            List<Future<String>> results = pool.invokeAll(List.of(send, send, send, send));
            assertThat(results.stream().map(ReportIntegrationTest::await).distinct()).hasSize(1);
        } finally {
            pool.shutdown();
        }
        assertThat(jdbc.sql("SELECT count(*) FROM hazard_report WHERE client_request_id = :k")
                .param("k", key).query(Long.class).single()).isEqualTo(1);
    }

    @Test
    void placeComesFromThePinOrFromTheEquipment() throws Exception {
        submit(UUID.randomUUID(), "NEAR_MISS", 0.008, 0.008, List.of())
                .andExpect(jsonPath("$.siteId").value(site.getId().toString()))
                .andExpect(jsonPath("$.locationId").doesNotExist());
        submit(UUID.randomUUID(), "NEAR_MISS", 0.02, 0.02, List.of())
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("OUTSIDE_SITE"));

        Equipment compressor = equipment.save(new Equipment(room, unique("EQ"), "Kompresör"));
        mvc.perform(post("/api/v1/reports").with(as(employee))
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("UNSAFE_ACT", 0.008, 0.008, List.of(),
                                ",\"equipmentId\":\"" + compressor.getId() + "\"")))
                .andExpect(jsonPath("$.locationId").value(room.getId().toString()))
                .andExpect(jsonPath("$.equipmentId").value(compressor.getId().toString()));
    }

    @Test
    void mediaRulesAreEnforced() throws Exception {
        submit(UUID.randomUUID(), "UNSAFE_CONDITION", 0.005, 0.005, List.of())
                .andExpect(jsonPath("$.code").value("PHOTO_REQUIRED"));

        UUID othersPhoto = uploadPhoto(createUser("EMPLOYEE"));
        submit(UUID.randomUUID(), "FAULT", 0.005, 0.005, List.of(othersPhoto))
                .andExpect(jsonPath("$.code").value("INVALID_ATTACHMENT"));

        UUID photo = uploadPhoto(employee);
        submit(UUID.randomUUID(), "FAULT", 0.005, 0.005, List.of(photo))
                .andExpect(status().isCreated());
        submit(UUID.randomUUID(), "FAULT", 0.005, 0.005, List.of(photo))
                .andExpect(jsonPath("$.code").value("INVALID_ATTACHMENT"));

        mvc.perform(post("/api/v1/reports").with(as(employee))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("NEAR_MISS", 0.005, 0.005, List.of(), "")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void specialistsSearchAllReportsAndEmployeesOnlySeeTheirOwn() throws Exception {
        AppUser specialist = createUser("EMPLOYEE", "OHS_SPECIALIST");
        String id = read(submit(UUID.randomUUID(), "UNSAFE_ACT", 0.0035, 0.0035, List.of(),
                "Elektrik panosundaki kablolar açıkta duruyor").andReturn(), "$.id");
        submit(UUID.randomUUID(), "NEAR_MISS", 0.008, 0.008, List.of(), "Forklift hızlı geçti");

        mvc.perform(get("/api/v1/reports").param("q", "kablo")
                        .param("locationId", building.getId().toString()).with(as(specialist)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(id))
                .andExpect(jsonPath("$.content[0].locationName").value("Pano Odası"));
        mvc.perform(get("/api/v1/reports").param("siteId", site.getId().toString())
                        .with(as(specialist)))
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get("/api/v1/reports/" + id).with(as(specialist))).andExpect(status().isOk());

        AppUser other = createUser("EMPLOYEE");
        mvc.perform(get("/api/v1/reports").with(as(other))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/reports/" + id).with(as(other))).andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/me/reports").with(as(other)))
                .andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/v1/me/reports").with(as(employee)))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].excerpt").value("Forklift hızlı geçti"));
    }

    private ResultActions submit(UUID key, String type, double dLon, double dLat,
            List<UUID> attachments) throws Exception {
        return submitAs(employee, key, type, dLon, dLat, attachments);
    }

    private ResultActions submit(UUID key, String type, double dLon, double dLat,
            List<UUID> attachments, String description) throws Exception {
        return mvc.perform(post("/api/v1/reports").with(as(employee))
                .header("Idempotency-Key", key.toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(type, dLon, dLat, attachments, "")
                        .replace("Test bildirimi", description)));
    }

    private ResultActions submitAs(AppUser user, UUID key, String type, double dLon,
            double dLat, List<UUID> attachments) throws Exception {
        return mvc.perform(post("/api/v1/reports").with(as(user))
                .header("Idempotency-Key", key.toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(type, dLon, dLat, attachments, "")));
    }

    private String body(String type, double dLon, double dLat, List<UUID> attachments,
            String extra) {
        String ids = String.join(",", attachments.stream().map(i -> "\"" + i + "\"").toList());
        return """
                {"type":"%s","description":"Test bildirimi","source":"WEB",
                 "position":{"type":"Point","coordinates":[%s,%s]},"attachmentIds":[%s]%s}"""
                .formatted(type, baseLon + dLon, 41 + dLat, ids, extra);
    }

    private List<List<Double>> square(double dLon, double dLat, double size) {
        double lon = baseLon + dLon;
        double lat = 41 + dLat;
        return List.of(List.of(lon, lat), List.of(lon + size, lat),
                List.of(lon + size, lat + size), List.of(lon, lat + size), List.of(lon, lat));
    }

    private org.locationtech.jts.geom.Polygon polygon(double dLon, double dLat, double size) {
        return new GeoJson.PolygonShape("Polygon", List.of(square(dLon, dLat, size))).toJts();
    }

    private static String await(Future<String> future) {
        try {
            return future.get();
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }
}
