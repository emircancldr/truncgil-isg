package com.truncgil.isg.organization.api;

import static org.assertj.core.api.Assertions.assertThat;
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
import com.truncgil.isg.testsupport.ApiTestSupport;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.PdfText;
import com.truncgil.isg.user.domain.AppUser;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** QR labels for chosen locations and equipment, 24 to an A4 page. */
@IntegrationTest
class QrLabelIntegrationTest extends ApiTestSupport {

    private static final String PATH = "/api/v1/admin/qr-labels.pdf";

    @Autowired private SiteRepository sites;
    @Autowired private LocationRepository locations;
    @Autowired private EquipmentRepository equipment;

    private AppUser admin;
    private Location room;
    private final List<Equipment> machines = new ArrayList<>();

    @BeforeEach
    void setUp() {
        admin = createUser("SYSTEM_ADMIN");
        Site site = sites.save(new Site(unique("S"), "Tesis"));
        Location building = locations.save(
                Location.root(site, unique("B"), "Üretim Binası", LocationType.BUILDING));
        room = building.child(unique("R"), "Kaynak Atölyesi", LocationType.ZONE);
        room.assignQrCode(QrCodes.newCode(QrCodes.LOCATION_PREFIX));
        locations.save(room);
        for (int i = 1; i <= 24; i++) {
            Equipment machine = new Equipment(room, unique("EQ"), "Kaynak robotu " + i);
            machine.assignQrCode(QrCodes.newCode(QrCodes.EQUIPMENT_PREFIX));
            machines.add(equipment.save(machine));
        }
    }

    @Test
    void labelsArePrintedWithNameWhereAndCode() throws Exception {
        MockHttpServletRequestBuilder request = get(PATH).with(as(admin))
                .param("locationIds", room.getId().toString());
        machines.forEach(m -> request.param("equipmentIds", m.getId().toString()));
        byte[] pdf = mvc.perform(request)
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .content().contentType(MediaType.APPLICATION_PDF))
                .andReturn().getResponse().getContentAsByteArray();

        assertThat(PdfText.pages(pdf)).isEqualTo(2);
        String text = PdfText.text(pdf);
        assertThat(text).contains("Kaynak Atölyesi", "Üretim Binası", room.getQrCode(),
                "Kaynak robotu 24", machines.getLast().getQrCode(),
                "Tehlike bildirmek için okutun");
    }

    @Test
    void choicesAreChecked() throws Exception {
        mvc.perform(get(PATH).with(as(admin)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("NO_LABELS"));
        mvc.perform(get(PATH).with(as(admin)).param("locationIds", UUID.randomUUID().toString()))
                .andExpect(status().isNotFound());
        mvc.perform(get(PATH).with(as(createUser("EMPLOYEE", "OHS_SPECIALIST")))
                        .param("locationIds", room.getId().toString()))
                .andExpect(status().isForbidden());
    }
}
