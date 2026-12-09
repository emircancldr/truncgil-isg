package com.truncgil.isg.media.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AttachmentTest {

    @Test
    void storageKeyDoesNotDependOnTheServerLanguage() {
        Locale previous = Locale.getDefault();
        Locale.setDefault(Locale.forLanguageTag("tr-TR"));
        try {
            Attachment attachment = Attachment.pending(AttachmentPurpose.EVIDENCE, "image/jpeg",
                    1024, UUID.randomUUID(), Instant.now());

            // "EVIDENCE".toLowerCase() gives "evıdence" (dotless i) under a Turkish locale.
            assertThat(attachment.getStorageKey()).startsWith("evidence/");
        } finally {
            Locale.setDefault(previous);
        }
    }
}
