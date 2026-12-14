package com.truncgil.isg.organization.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import org.springframework.test.web.servlet.ResultActions;

/** A record deactivated by mistake comes back, because its code cannot be used again. */
@IntegrationTest
class OrganizationActivationIntegrationTest extends ApiTestSupport {

    private AppUser admin;

    @BeforeEach
    void setUp() {
        admin = createUser("EMPLOYEE", "SYSTEM_ADMIN");
    }

    @Test
    void aSubUnitComesBackOnlyUnderAnActiveParent() throws Exception {
        String parent = createUnit(null);
        String child = createUnit(parent);
        change("units", child, "deactivate", 0).andExpect(jsonPath("$.active").value(false));
        change("units", parent, "deactivate", 0).andExpect(jsonPath("$.active").value(false));

        change("units", child, "activate", 1)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("PARENT_INACTIVE"));
        change("units", parent, "activate", 0).andExpect(status().isConflict());
        change("units", parent, "activate", 1)
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ETAG, "\"2\""))
                .andExpect(jsonPath("$.active").value(true));
        change("units", child, "activate", 1).andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void locationsAndEquipmentComeBackFromTheTopDown() throws Exception {
        String siteId = createSite();
        String building = createLocation(siteId, null);
        String room = createLocation(siteId, building);
        String equipment = create("equipment", """
                {"locationId":"%s","code":"%s","name":"Pres","criticality":"LOW"}"""
                .formatted(room, unique("EQ")));
        change("equipment", equipment, "deactivate", 0).andExpect(status().isOk());
        change("locations", room, "deactivate", 0).andExpect(status().isOk());
        change("locations", building, "deactivate", 0).andExpect(status().isOk());

        change("equipment", equipment, "activate", 1)
                .andExpect(jsonPath("$.code").value("INVALID_LOCATION"));
        change("locations", room, "activate", 1)
                .andExpect(jsonPath("$.code").value("PARENT_INACTIVE"));
        change("locations", building, "activate", 1).andExpect(status().isOk());
        change("locations", room, "activate", 1).andExpect(status().isOk());
        change("equipment", equipment, "activate", 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void sitesAndCategoriesAreReactivated() throws Exception {
        String site = createSite();
        String category = create("categories", """
                {"code":"%s","name":"Elektrik"}""".formatted(unique("C")));
        change("sites", site, "deactivate", 0).andExpect(jsonPath("$.active").value(false));
        change("sites", site, "activate", 1).andExpect(jsonPath("$.active").value(true));
        change("categories", category, "deactivate", 0)
                .andExpect(jsonPath("$.active").value(false));
        change("categories", category, "activate", 1)
                .andExpect(jsonPath("$.active").value(true));
    }

    private ResultActions change(String resource, String id, String action, int version)
            throws Exception {
        return mvc.perform(post("/api/v1/admin/" + resource + "/" + id + "/" + action)
                .header(HttpHeaders.IF_MATCH, "\"" + version + "\"").with(as(admin)));
    }

    private String createSite() throws Exception {
        return create("sites", """
                {"code":"%s","name":"Test Tesisi"}""".formatted(unique("S")));
    }

    private String createLocation(String siteId, String parentId) throws Exception {
        return create("locations", """
                {"siteId":"%s","parentId":%s,"code":"%s","name":"Alan","type":"ZONE"}"""
                .formatted(siteId, json(parentId), unique("L")));
    }

    private String createUnit(String parentId) throws Exception {
        return create("units", """
                {"code":"%s","name":"Birim","type":"UNIT","parentId":%s}"""
                .formatted(unique("U"), json(parentId)));
    }

    private static String json(String id) {
        return id == null ? "null" : "\"" + id + "\"";
    }

    private String create(String resource, String body) throws Exception {
        return read(mvc.perform(post("/api/v1/admin/" + resource).with(as(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn(), "$.id");
    }
}
