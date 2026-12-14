package com.truncgil.isg.user.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitType;
import com.truncgil.isg.testsupport.ApiTestSupport;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.MemberRole;
import com.truncgil.isg.user.domain.UnitMemberRepository;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.mock.web.MockPart;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class UserImportIntegrationTest extends ApiTestSupport {

    private static final String INITIAL_PASSWORD = "İlk-Şifre-2026";

    @Autowired private UnitMemberRepository unitMembers;

    private AppUser admin;
    private Unit unit;

    @BeforeEach
    void setUp() {
        admin = createUser("EMPLOYEE", "SYSTEM_ADMIN");
        unit = createUnit();
    }

    @Test
    void fiftyEmployeesFromExcelAreImportedAndUpdatedOnTheSecondRun() throws Exception {
        String prefix = unique("X");
        byte[] excel = excel(prefix, 50);

        upload("personel.xlsx", excel, INITIAL_PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRows").value(50))
                .andExpect(jsonPath("$.createdRows").value(50))
                .andExpect(jsonPath("$.errorRows").value(0));

        AppUser manager = users.findByEmployeeNo(prefix + "-1").orElseThrow();
        assertThat(manager.isMustChangePassword()).isTrue();
        assertThat(manager.getJobTitle()).isEqualTo("Teknisyen");
        assertThat(roles.findCodesByUserId(manager.getId())).containsExactly("EMPLOYEE");
        assertThat(unitMembers.findByIdUserId(manager.getId())).singleElement()
                .satisfies(m -> assertThat(m.getMemberRole()).isEqualTo(MemberRole.MANAGER));
        mvc.perform(post("/api/v1/auth/login").with(r -> {
                    r.setRemoteAddr("10.40.0.1");
                    return r;
                })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"login\":\"%s-7\",\"password\":\"%s\"}"
                                .formatted(prefix, INITIAL_PASSWORD)))
                .andExpect(jsonPath("$.passwordChangeRequired").value(true));

        upload("personel.xlsx", excel, INITIAL_PASSWORD)
                .andExpect(jsonPath("$.createdRows").value(0))
                .andExpect(jsonPath("$.updatedRows").value(50));
    }

    @Test
    void sampleFileInTheDocsImportsWithoutErrors() throws Exception {
        for (String code : new String[] {"ELEK", "MEK"}) {
            if (units.findByCode(code).isEmpty()) {
                units.save(new Unit(code, code, UnitType.UNIT));
            }
        }
        byte[] sample = Files.readAllBytes(Path.of("../docs/samples/personel-ornek.csv"));

        upload("personel-ornek.csv", sample, INITIAL_PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRows").value(50))
                .andExpect(jsonPath("$.errorRows").value(0));
        assertThat(users.findByEmployeeNo("20001").orElseThrow().getFullName())
                .isEqualTo("Mustafa Yılmaz");
    }

    @Test
    void turkishCsvWithErrorsImportsTheGoodRowsAndReportsTheRest() throws Exception {
        String a = unique("A");
        String csv = String.join("\r\n",
                "Sicil No;Ad Soyad;E-posta;Birim Kodu;Birim Rolü",
                a + "-1;Şükrü Öztürk;" + a.toLowerCase() + "@example.com;" + unit.getCode() + ";Sorumlu",
                a + "-2;;bozuk-eposta;;",
                a + "-3;Gül Çelik;;YOK-BIRIM;",
                a + "-1;Tekrar Eden;;;");
        byte[] content = csv.getBytes(Charset.forName("windows-1254"));

        MvcResult result = upload("personel.csv", content, INITIAL_PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRows").value(4))
                .andExpect(jsonPath("$.createdRows").value(1))
                .andExpect(jsonPath("$.errorRows").value(3))
                .andExpect(jsonPath("$.errors[0].row").value(3))
                .andReturn();

        assertThat(users.findByEmployeeNo(a + "-1").orElseThrow().getFullName())
                .isEqualTo("Şükrü Öztürk");
        String jobId = read(result, "$.jobId");
        mvc.perform(get("/api/v1/admin/users/import/" + jobId).with(as(admin)))
                .andExpect(jsonPath("$.successRows").value(1))
                .andExpect(jsonPath("$.hasErrorReport").value(true));
        String report = mvc.perform(get("/api/v1/admin/users/import/" + jobId + "/errors.csv")
                        .with(as(admin)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(report).startsWith("﻿Satır;Sicil No;Hata")
                .contains("Birim kodu bulunamadı veya pasif: YOK-BIRIM")
                .contains("Sicil no dosyada tekrar ediyor (ilk kez satır 2)");
    }

    @Test
    void previewShowsWhatTheImportWouldDoWithoutSavingIt() throws Exception {
        AppUser known = createUser("EMPLOYEE");
        String prefix = unique("P");
        String csv = String.join("\r\n",
                "Sicil No;Ad Soyad;E-posta;Birim Kodu;Birim Rolü",
                prefix + "-1;Gül Çelik;;" + unit.getCode() + ";Sorumlu",
                known.getEmployeeNo() + ";Yeni Ad;;;",
                prefix + "-2;;;;",
                prefix + "-3;Can Demir;;YOK-BIRIM;");

        mvc.perform(multipart("/api/v1/admin/users/import/preview")
                        .file(new MockMultipartFile("file", "personel.csv", "text/csv",
                                csv.getBytes(StandardCharsets.UTF_8)))
                        .with(as(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRows").value(4))
                .andExpect(jsonPath("$.newRows").value(1))
                .andExpect(jsonPath("$.existingRows").value(1))
                .andExpect(jsonPath("$.errorRows").value(2))
                .andExpect(jsonPath("$.rows.length()").value(2))
                .andExpect(jsonPath("$.rows[0].unitName").value(unit.getName()))
                .andExpect(jsonPath("$.rows[0].memberRole").value("MANAGER"))
                .andExpect(jsonPath("$.rows[0].existing").value(false))
                .andExpect(jsonPath("$.rows[1].existing").value(true))
                .andExpect(jsonPath("$.errors[0].row").value(4))
                .andExpect(jsonPath("$.errors[1].message")
                        .value("Birim kodu bulunamadı veya pasif: YOK-BIRIM"));

        assertThat(users.findByEmployeeNo(prefix + "-1")).isEmpty();
        assertThat(users.findByEmployeeNo(known.getEmployeeNo()).orElseThrow().getFullName())
                .isEqualTo(known.getFullName());
    }

    @Test
    void updatingKnownEmployeesNeedsNoInitialPassword() throws Exception {
        AppUser known = createUser("EMPLOYEE");
        String csv = "Sicil No;Ad Soyad\r\n" + known.getEmployeeNo() + ";Yeni Ad";

        mvc.perform(multipart("/api/v1/admin/users/import")
                        .file(new MockMultipartFile("file", "personel.csv", "text/csv",
                                csv.getBytes(StandardCharsets.UTF_8)))
                        .with(as(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.updatedRows").value(1));
    }

    @Test
    void initialPasswordInTheUrlIsIgnored() throws Exception {
        mvc.perform(multipart("/api/v1/admin/users/import")
                        .file(new MockMultipartFile("file", "personel.xlsx", null,
                                excel(unique("U"), 1)))
                        .queryParam("initialPassword", INITIAL_PASSWORD)
                        .with(as(admin)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("PASSWORD_TOO_SHORT"));
    }

    @Test
    void badFilesAndWeakPasswordsAreRejected() throws Exception {
        upload("x.csv", "Ad Soyad;Unvan\r\nAli;Usta".getBytes(StandardCharsets.UTF_8),
                INITIAL_PASSWORD)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("MISSING_COLUMNS"));
        upload("x.xlsx", new byte[] {'P', 'K', 3, 4, 0, 0, 0}, INITIAL_PASSWORD)
                .andExpect(jsonPath("$.code").value("UNREADABLE_FILE"));
        upload("x.xlsx", excel(unique("W"), 1), "kisa")
                .andExpect(jsonPath("$.code").value("PASSWORD_TOO_SHORT"));
    }

    @Test
    void templateHasTheExpectedColumns() throws Exception {
        byte[] template = mvc.perform(get("/api/v1/admin/users/import/template.xlsx")
                        .with(as(admin)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();

        try (Workbook workbook = new XSSFWorkbook(new ByteArrayInputStream(template))) {
            Row header = workbook.getSheetAt(0).getRow(0);
            assertThat(header.getCell(0).getStringCellValue()).isEqualTo("Sicil No");
            assertThat(header.getCell(6).getStringCellValue()).isEqualTo("Birim Rolü");
        }
    }

    private byte[] excel(String prefix, int count) throws Exception {
        try (Workbook workbook = new XSSFWorkbook();
                ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet();
            String[] headers = {"Sicil No", "Ad Soyad", "E-posta", "Telefon", "Unvan",
                "Birim Kodu", "Birim Rolü"};
            Row header = sheet.createRow(0);
            for (int i = 0; i < headers.length; i++) {
                header.createCell(i).setCellValue(headers[i]);
            }
            for (int n = 1; n <= count; n++) {
                Row row = sheet.createRow(n);
                row.createCell(0).setCellValue(prefix + "-" + n);
                row.createCell(1).setCellValue("Çalışan " + n);
                row.createCell(2).setCellValue((prefix + "-" + n).toLowerCase() + "@example.com");
                row.createCell(3).setCellValue("0555 000 00 " + String.format("%02d", n));
                row.createCell(4).setCellValue("Teknisyen");
                row.createCell(5).setCellValue(unit.getCode());
                row.createCell(6).setCellValue(n == 1 ? "Sorumlu" : "Personel");
            }
            workbook.write(out);
            return out.toByteArray();
        }
    }

    private ResultActions upload(String name, byte[] content, String initialPassword)
            throws Exception {
        return mvc.perform(multipart("/api/v1/admin/users/import")
                .file(new MockMultipartFile("file", name, "application/octet-stream", content))
                .part(new MockPart("initialPassword",
                        initialPassword.getBytes(StandardCharsets.UTF_8)))
                .with(as(admin)));
    }
}
