package com.truncgil.isg.media.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.truncgil.isg.media.application.AttachmentCleanup;
import com.truncgil.isg.media.application.ObjectStorage;
import com.truncgil.isg.media.domain.AttachmentRepository;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.MediaTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

@IntegrationTest
class AttachmentCleanupIntegrationTest extends MediaTestSupport {

    @Autowired private AttachmentCleanup cleanup;
    @Autowired private AttachmentRepository attachments;
    @Autowired private ObjectStorage storage;
    @Autowired private JdbcClient jdbc;

    @Test
    void uploadsNotLinkedWithinADayAreDeletedWithTheirFiles() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        UUID old = uploadPhoto(user);
        UUID recent = uploadPhoto(user);
        String key = attachments.findById(old).orElseThrow().getStorageKey();
        jdbc.sql("UPDATE attachment SET created_at = now() - interval '25 hours' WHERE id = :id")
                .param("id", old).update();

        cleanup.deleteOrphans();

        assertThat(attachments.findById(old)).isEmpty();
        assertThat(storage.size(key)).isEmpty();
        assertThat(attachments.findById(recent)).isPresent();
    }
}
