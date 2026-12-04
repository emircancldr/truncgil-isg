package com.truncgil.isg.media.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.MediaTestSupport;
import com.truncgil.isg.testsupport.TestMedia;
import com.truncgil.isg.user.domain.AppUser;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HexFormat;
import java.util.UUID;
import org.apache.commons.imaging.Imaging;
import org.apache.commons.imaging.formats.jpeg.JpegImageMetadata;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

@IntegrationTest
class AttachmentIntegrationTest extends MediaTestSupport {

    private AppUser employee;

    @BeforeEach
    void setUp() {
        employee = createUser("EMPLOYEE");
    }

    @Test
    void photoIsCheckedCleanedHashedAndGetsAThumbnail() throws Exception {
        byte[] photo = TestMedia.phonePhoto(800, 600, 6);
        UUID id = upload(employee, "image/jpeg", photo, "REPORT");

        MvcResult result = mvc.perform(get("/api/v1/attachments/" + id).with(as(employee)))
                .andExpect(jsonPath("$.status").value("READY"))
                .andExpect(jsonPath("$.mimeType").value("image/jpeg"))
                .andReturn();

        byte[] stored = download(read(result, "$.downloadUrl"));
        String sha256 = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(stored));
        assertThat((String) read(result, "$.sha256")).isEqualTo(sha256);
        assertThat(((JpegImageMetadata) Imaging.getMetadata(stored)).getExif().getGpsInfo()).isNull();
        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                mvc.perform(get("/api/v1/attachments/" + id).with(as(employee)))
                        .andExpect(jsonPath("$.thumbnailUrl").isNotEmpty()));
    }

    @Test
    void videoLengthIsChecked() throws Exception {
        UUID ok = upload(employee, "video/mp4", TestMedia.mp4(12), "REPORT");
        mvc.perform(get("/api/v1/attachments/" + ok).with(as(employee)))
                .andExpect(jsonPath("$.durationSec").value(12));

        byte[] tooLong = TestMedia.mp4(45);
        MvcResult ticket = requestUpload(employee, "video/mp4", tooLong.length, "REPORT");
        put(read(ticket, "$.uploadUrl"), "video/mp4", tooLong);
        complete(read(ticket, "$.attachmentId"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("VIDEO_TOO_LONG"));
    }

    @Test
    void fileThatIsNotWhatItClaimsIsRejectedAndDeleted() throws Exception {
        byte[] fake = "<html>not a photo</html>".getBytes();
        MvcResult ticket = requestUpload(employee, "image/jpeg", fake.length, "REPORT");
        String url = read(ticket, "$.uploadUrl");
        put(url, "image/jpeg", fake);

        complete(read(ticket, "$.attachmentId"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_MEDIA_TYPE"));
        complete(read(ticket, "$.attachmentId"))
                .andExpect(jsonPath("$.code").value("UPLOAD_MISSING"));
    }

    @Test
    void signedAddressOnlyAcceptsTheAnnouncedTypeAndSize() throws Exception {
        byte[] photo = TestMedia.phonePhoto(64, 48, 1);
        MvcResult ticket = requestUpload(employee, "image/jpeg", photo.length, "REPORT");

        assertThat(put(read(ticket, "$.uploadUrl"), "text/html", photo)).isEqualTo(403);
        complete(read(ticket, "$.attachmentId"))
                .andExpect(jsonPath("$.code").value("UPLOAD_MISSING"));
    }

    @Test
    void unsupportedTypesTooLargeFilesAndEvidenceWithoutPermissionAreRefused() throws Exception {
        uploadUrl("REPORT", "image/heic", 1000)
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_MEDIA_TYPE"));
        uploadUrl("REPORT", "image/jpeg", 11L * 1024 * 1024)
                .andExpect(jsonPath("$.code").value("FILE_TOO_LARGE"));
        uploadUrl("EVIDENCE", "image/jpeg", 1000).andExpect(status().isForbidden());
    }

    @Test
    void uploadsAreVisibleOnlyToTheirOwner() throws Exception {
        UUID id = uploadPhoto(employee);
        AppUser other = createUser("EMPLOYEE");

        mvc.perform(get("/api/v1/attachments/" + id).with(as(other)))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/attachments/" + id + "/complete").with(as(other)))
                .andExpect(status().isNotFound());
    }

    private org.springframework.test.web.servlet.ResultActions complete(String id)
            throws Exception {
        return mvc.perform(post("/api/v1/attachments/" + id + "/complete").with(as(employee)));
    }

    private org.springframework.test.web.servlet.ResultActions uploadUrl(String purpose,
            String type, long size) throws Exception {
        return mvc.perform(post("/api/v1/attachments/upload-url").with(as(employee))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"purpose\":\"%s\",\"contentType\":\"%s\",\"sizeBytes\":%d}"
                        .formatted(purpose, type, size)));
    }
}
