package com.truncgil.isg.testsupport;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.user.domain.AppUser;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

/** Uploads files the way the apps do: ask for an address, PUT the file, then complete. */
public abstract class MediaTestSupport extends ApiTestSupport {

    protected final HttpClient http = HttpClient.newHttpClient();

    protected UUID uploadPhoto(AppUser user) throws Exception {
        return upload(user, "image/jpeg", TestMedia.phonePhoto(64, 48, 1), "REPORT");
    }

    /** Uploads and completes; returns the attachment id. */
    protected UUID upload(AppUser user, String contentType, byte[] content, String purpose)
            throws Exception {
        MvcResult ticket = requestUpload(user, contentType, content.length, purpose);
        assertUploaded(put(read(ticket, "$.uploadUrl"), contentType, content));
        String id = read(ticket, "$.attachmentId");
        mvc.perform(post("/api/v1/attachments/" + id + "/complete").with(as(user)))
                .andExpect(status().isOk());
        return UUID.fromString(id);
    }

    protected MvcResult requestUpload(AppUser user, String contentType, long size,
            String purpose) throws Exception {
        return mvc.perform(post("/api/v1/attachments/upload-url").with(as(user))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"purpose\":\"%s\",\"contentType\":\"%s\",\"sizeBytes\":%d}"
                                .formatted(purpose, contentType, size)))
                .andExpect(status().isOk())
                .andReturn();
    }

    protected int put(String url, String contentType, byte[] content) throws Exception {
        return http.send(HttpRequest.newBuilder(URI.create(url))
                        .header("Content-Type", contentType)
                        .PUT(HttpRequest.BodyPublishers.ofByteArray(content)).build(),
                HttpResponse.BodyHandlers.discarding()).statusCode();
    }

    protected byte[] download(String url) throws Exception {
        HttpResponse<byte[]> response = http.send(HttpRequest.newBuilder(URI.create(url)).build(),
                HttpResponse.BodyHandlers.ofByteArray());
        if (response.statusCode() != 200) {
            throw new IllegalStateException("Download failed with " + response.statusCode());
        }
        return response.body();
    }

    private static void assertUploaded(int status) {
        if (status != 200) {
            throw new IllegalStateException("Upload failed with " + status);
        }
    }
}
