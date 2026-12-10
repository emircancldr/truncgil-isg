package com.truncgil.isg.analytics.application;

import static org.assertj.core.api.Assertions.assertThat;

import com.truncgil.isg.analytics.application.ClosureForm.Photo;
import com.truncgil.isg.analytics.application.ClosureFormService.PrintedForm;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class ClosureFormRecordsTest {

    private static final Instant AT = Instant.parse("2026-12-10T08:00:00Z");

    @Test
    void photosAreEqualWhenTheirBytesAre() {
        Photo photo = new Photo(new byte[] {1, 2, 3}, AT);

        assertThat(photo).isEqualTo(new Photo(new byte[] {1, 2, 3}, AT))
                .hasSameHashCodeAs(new Photo(new byte[] {1, 2, 3}, AT))
                .isNotEqualTo(new Photo(new byte[] {1, 2, 4}, AT))
                .isNotEqualTo(new Photo(new byte[] {1, 2, 3}, AT.plusSeconds(1)));
        assertThat(photo.toString()).contains("3 bytes").doesNotContain("[B@");
    }

    @Test
    void printedFormsAreEqualWhenTheirBytesAre() {
        PrintedForm form = new PrintedForm("IE-2026-000001", new byte[] {7, 8});

        assertThat(form).isEqualTo(new PrintedForm("IE-2026-000001", new byte[] {7, 8}))
                .hasSameHashCodeAs(new PrintedForm("IE-2026-000001", new byte[] {7, 8}))
                .isNotEqualTo(new PrintedForm("IE-2026-000002", new byte[] {7, 8}))
                .isNotEqualTo(new PrintedForm("IE-2026-000001", new byte[] {7}));
        assertThat(form.toString()).contains("IE-2026-000001", "2 bytes");
    }
}
