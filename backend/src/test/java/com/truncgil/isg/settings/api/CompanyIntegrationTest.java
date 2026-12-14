package com.truncgil.isg.settings.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.PdfText;
import com.truncgil.isg.testsupport.TestMedia;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/** The company's name and logo: set by administrators, seen by everyone and on printed forms. */
@IntegrationTest
class CompanyIntegrationTest extends WorkflowTestSupport {

    private static final String LOGO = "/api/v1/admin/company/logo";
    private static final String NAME = "/api/v1/admin/settings/company.name";

    @Autowired private JdbcClient jdbc;

    private AppUser admin;

    @BeforeEach
    void setUp() {
        createCast();
        admin = createUser("EMPLOYEE", "SYSTEM_ADMIN");
    }

    /** The database is shared by all tests. */
    @AfterEach
    void restoreDefaults() {
        jdbc.sql("DELETE FROM company_logo").update();
        jdbc.sql("UPDATE system_setting SET value = '\"\"'::jsonb WHERE key = 'company.name'")
                .update();
    }

    @Test
    void everyoneSeesTheNameAndLogoAnAdministratorSets() throws Exception {
        mvc.perform(get("/api/v1/company").with(as(reporter)))
                .andExpect(jsonPath("$.name").doesNotExist())
                .andExpect(jsonPath("$.logoVersion").doesNotExist());
        mvc.perform(get("/api/v1/company/logo.png").with(as(reporter)))
                .andExpect(status().isNotFound());

        rename("Örnek Çelik A.Ş.");
        upload(admin, TestMedia.phonePhoto(900, 300, 1)).andExpect(status().isOk())
                .andExpect(jsonPath("$.logoVersion").isNotEmpty());
        mvc.perform(get("/api/v1/company").with(as(reporter)))
                .andExpect(jsonPath("$.name").value("Örnek Çelik A.Ş."))
                .andExpect(jsonPath("$.logoVersion").isNotEmpty());
        mvc.perform(get("/api/v1/company/logo.png").with(as(reporter)))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        mvc.perform(delete(LOGO).with(as(admin))).andExpect(status().isNoContent());
        mvc.perform(delete(LOGO).with(as(admin))).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/company").with(as(reporter)))
                .andExpect(jsonPath("$.logoVersion").doesNotExist());
        mvc.perform(get("/api/v1/admin/audit-logs").with(as(admin))
                        .param("actorId", admin.getId().toString())
                        .param("entityId", "company.logo"))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].before.uploadedAt").isNotEmpty())
                .andExpect(jsonPath("$.items[0].after").doesNotExist())
                .andExpect(jsonPath("$.items[1].after.uploadedAt").isNotEmpty());
    }

    @Test
    void onlyAdministratorsChangeTheLogoAndOnlyToAPicture() throws Exception {
        upload(specialist, TestMedia.phonePhoto(10, 10, 1)).andExpect(status().isForbidden());
        mvc.perform(delete(LOGO).with(as(specialist))).andExpect(status().isForbidden());
        upload(admin, "logo".getBytes(StandardCharsets.UTF_8))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("INVALID_LOGO"));
        mvc.perform(get("/api/v1/company")).andExpect(status().isUnauthorized());
    }

    @Test
    void theClosureFormCarriesTheLetterhead() throws Exception {
        String wo = workOrderFrom(reviewedReport());
        assertThat(PdfText.images(closureForm(wo))).isZero();

        rename("Örnek Çelik A.Ş.");
        upload(admin, TestMedia.phonePhoto(900, 300, 1)).andExpect(status().isOk());
        byte[] pdf = closureForm(wo);
        assertThat(PdfText.text(pdf)).contains("Örnek Çelik A.Ş.");
        assertThat(PdfText.images(pdf)).isEqualTo(1);
    }

    private byte[] closureForm(String workOrder) throws Exception {
        return mvc.perform(get("/api/v1/work-orders/" + workOrder + "/closure-form.pdf")
                        .with(as(specialist)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
    }

    private ResultActions upload(AppUser user, byte[] file) throws Exception {
        return mvc.perform(multipart(HttpMethod.PUT, LOGO)
                .file(new MockMultipartFile("file", "logo.jpg", "image/jpeg", file))
                .with(as(user)));
    }

    private void rename(String name) throws Exception {
        String etag = mvc.perform(get(NAME).with(as(admin)))
                .andReturn().getResponse().getHeader(HttpHeaders.ETAG);
        mvc.perform(MockMvcRequestBuilders.put(NAME).with(as(admin)).header(HttpHeaders.IF_MATCH, etag)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"value\":\"" + name + "\"}"))
                .andExpect(status().isOk());
    }
}
