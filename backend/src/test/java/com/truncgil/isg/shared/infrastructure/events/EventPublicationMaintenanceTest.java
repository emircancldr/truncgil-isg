package com.truncgil.isg.shared.infrastructure.events;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.modulith.events.CompletedEventPublications;
import org.springframework.modulith.events.EventPublication;
import org.springframework.modulith.events.FailedEventPublications;
import org.springframework.modulith.events.ResubmissionOptions;

class EventPublicationMaintenanceTest {

    private final FailedEventPublications failed = mock(FailedEventPublications.class);
    private final CompletedEventPublications completed = mock(CompletedEventPublications.class);
    private final EventPublicationMaintenance maintenance =
            new EventPublicationMaintenance(failed, completed);

    @Test
    void failedListenersAreRetriedUntilTheAttemptLimit() {
        maintenance.resubmitFailed();

        ArgumentCaptor<ResubmissionOptions> options =
                ArgumentCaptor.forClass(ResubmissionOptions.class);
        verify(failed).resubmit(options.capture());
        assertThat(options.getValue().getMinAge()).isEqualTo(Duration.ofMinutes(5));
        assertThat(options.getValue().getFilter().test(attempts(3))).isTrue();
        assertThat(options.getValue().getFilter().test(attempts(10))).isFalse();
    }

    @Test
    void finishedEntriesAreKeptForAWeek() {
        maintenance.deleteCompleted();

        verify(completed).deletePublicationsOlderThan(Duration.ofDays(7));
    }

    private static EventPublication attempts(int count) {
        EventPublication publication = mock(EventPublication.class);
        when(publication.getCompletionAttempts()).thenReturn(count);
        return publication;
    }
}
