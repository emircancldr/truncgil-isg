package com.truncgil.isg.organization.api;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.ApiTestSupport;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.user.domain.AppUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class OrganizationAdminIntegrationTest extends ApiTestSupport {

    static final String SQUARE = "[[[29.0,41.0],[29.002,41.0],[29.002,41.002],[29.0,41.002],[29.0,41.0]]]";

    private AppUser admin;

    @BeforeEach
    void setUp() {
        admin = createUser("EMPLOYEE", "SYSTEM_ADMIN");
    }

    @Test
    void siteChangesAreGuardedByTheETag() throws Exception {
        String code = unique("S");
        MvcResult created = send(post("/api/v1/admin/sites"), """
                {"code":"%s","name":"İstanbul Fabrikası","address":"Tuzla",
                 "boundary":{"type":"MultiPolygon","coordinates":[%s]}}""".formatted(code, SQUARE))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.ETAG, "\"0\""))
                .andExpect(header().string(HttpHeaders.LOCATION, matchesPattern(".*/api/v1/admin/sites/.+")))
                .andExpect(jsonPath("$.boundary.coordinates[0][0][1][0]").value(29.002))
                .andReturn();
        String id = read(created, "$.id");
        String update = """
                {"name":"İstanbul Tuzla Fabrikası","address":"Tuzla OSB"}""";

        send(put("/api/v1/admin/sites/" + id), update)
                .andExpect(status().isPreconditionRequired());
        send(put("/api/v1/admin/sites/" + id).header(HttpHeaders.IF_MATCH, "\"0\""), update)
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ETAG, "\"1\""))
                .andExpect(jsonPath("$.boundary").doesNotExist());
        send(put("/api/v1/admin/sites/" + id).header(HttpHeaders.IF_MATCH, "\"0\""), update)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("VERSION_CONFLICT"));
        send(post("/api/v1/admin/sites"), """
                {"code":"%s","name":"Kopya"}""".formatted(code))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CODE_ALREADY_USED"));
    }

    @Test
    void invalidGeometryIsRejected() throws Exception {
        send(post("/api/v1/admin/sites"), """
                {"code":"%s","name":"Hatalı","boundary":{"type":"MultiPolygon",
                 "coordinates":[[[[29.0,41.0],[29.1,41.1],[29.1,41.0],[29.0,41.1],[29.0,41.0]]]]}}"""
                .formatted(unique("S")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("INVALID_GEOMETRY"));
    }

    @Test
    void locationTreeIsBuiltWithGeneratedPathsAndQrCodes() throws Exception {
        String siteId = createSite();
        String building = createLocation(siteId, null, "B1", "BUILDING", SQUARE);
        String floor = createLocation(siteId, building, "B1-K1", "FLOOR", null);
        createLocation(siteId, floor, "B1-K1-01", "ROOM", null);

        mvc.perform(get("/api/v1/admin/locations").param("siteId", siteId).with(as(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].code").value(contains("B1", "B1-K1", "B1-K1-01")))
                .andExpect(jsonPath("$[*].depth").value(contains(1, 2, 3)))
                .andExpect(jsonPath("$[2].qrCode").value(matchesPattern("L-[A-Z2-9]{10}")));
        createLocationRequest(siteId, building, "B1-K1", "FLOOR")
                .andExpect(status().isConflict());
        createLocationRequest(createSite(), building, "X1", "FLOOR")
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("INVALID_PARENT"));
        send(post("/api/v1/admin/locations/" + floor + "/deactivate")
                .header(HttpHeaders.IF_MATCH, "\"0\""), "")
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("LOCATION_IN_USE"));
    }

    @Test
    void unitsCategoriesAndEquipmentAreManaged() throws Exception {
        String unitCode = unique("U");
        String unitId = read(send(post("/api/v1/admin/units"), """
                {"code":"%s","name":"Bakım Müdürlüğü","type":"DEPARTMENT"}""".formatted(unitCode))
                .andExpect(status().isCreated()).andReturn(), "$.id");
        send(post("/api/v1/admin/units"), """
                {"code":"%s","name":"Elektrik Bakım","type":"UNIT","parentId":"%s"}"""
                .formatted(unique("U"), unitId))
                .andExpect(jsonPath("$.parentId").value(unitId));
        send(post("/api/v1/admin/units/" + unitId + "/deactivate")
                .header(HttpHeaders.IF_MATCH, "\"0\""), "")
                .andExpect(jsonPath("$.code").value("UNIT_HAS_ACTIVE_CHILDREN"));

        send(post("/api/v1/admin/categories"), """
                {"code":"%s","name":"Elektrik","defaultUnitId":"%s","defaultPriority":"P2"}"""
                .formatted(unique("C"), unitId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.defaultPriority").value("P2"));

        String siteId = createSite();
        String location = createLocation(siteId, null, "B1", "BUILDING", null);
        String equipmentCode = unique("EQ");
        send(post("/api/v1/admin/equipment"), """
                {"locationId":"%s","unitId":"%s","code":"%s","name":"Kompresör 3",
                 "type":"Kompresör","criticality":"HIGH"}""".formatted(location, unitId, equipmentCode))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.qrCode").value(matchesPattern("E-[A-Z2-9]{10}")));
        mvc.perform(get("/api/v1/admin/equipment").param("locationId", location)
                        .param("q", "kompresör").with(as(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].code").value(equipmentCode));
        mvc.perform(get("/api/v1/admin/equipment").param("sort", "nope").with(as(admin)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_SORT"));
    }

    String createSite() throws Exception {
        return read(send(post("/api/v1/admin/sites"), """
                {"code":"%s","name":"Test Tesisi"}""".formatted(unique("S")))
                .andExpect(status().isCreated()).andReturn(), "$.id");
    }

    String createLocation(String siteId, String parentId, String code, String type,
            String area) throws Exception {
        String areaJson = area == null ? "null" : "{\"type\":\"Polygon\",\"coordinates\":" + area + "}";
        return read(send(post("/api/v1/admin/locations"), """
                {"siteId":"%s","parentId":%s,"code":"%s","name":"Alan %s","type":"%s","area":%s}"""
                .formatted(siteId, parentId == null ? "null" : "\"" + parentId + "\"", code, code,
                        type, areaJson))
                .andExpect(status().isCreated()).andReturn(), "$.id");
    }

    private ResultActions createLocationRequest(String siteId, String parentId, String code,
            String type) throws Exception {
        return send(post("/api/v1/admin/locations"), """
                {"siteId":"%s","parentId":"%s","code":"%s","name":"Alan","type":"%s"}"""
                .formatted(siteId, parentId, code, type));
    }

    private ResultActions send(
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
            String body) throws Exception {
        return mvc.perform(request.with(as(admin))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }
}
