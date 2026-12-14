package com.truncgil.isg.analytics.application;

import com.truncgil.isg.analytics.application.ClosureForm.Event;
import com.truncgil.isg.analytics.application.ClosureForm.Header;
import com.truncgil.isg.analytics.application.ClosureForm.Photo;
import com.truncgil.isg.analytics.application.ClosureFormQueries.PhotoRef;
import com.truncgil.isg.analytics.application.ClosureFormQueries.TimelineRow;
import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.settings.CompanyProfile;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.time.Clock;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Work order closure forms as PDF. The caller needs an analytics permission and must be able to
 * see the work order; a hidden one answers 404 and is written to the audit log.
 */
@Service
@Transactional(readOnly = true)
public class ClosureFormService {

    static final int MAX_PHOTOS = 6;
    static final int MAX_EVENTS = 150;

    private final ClosureFormQueries queries;
    private final ClosureFormRenderer renderer;
    private final Attachments attachments;
    private final AnalyticsAccess access;
    private final AnalyticsSettings settings;
    private final CompanyProfile company;
    private final Clock clock;

    ClosureFormService(ClosureFormQueries queries, ClosureFormRenderer renderer,
            Attachments attachments, AnalyticsAccess access, AnalyticsSettings settings,
            CompanyProfile company, Clock clock) {
        this.queries = queries;
        this.renderer = renderer;
        this.attachments = attachments;
        this.access = access;
        this.settings = settings;
        this.company = company;
        this.clock = clock;
    }

    public PrintedForm print(UUID workOrderId) {
        access.requireWorkOrder(workOrderId);
        Instant now = clock.instant();
        Header header = queries.header(workOrderId, now)
                .orElseThrow(() -> new NotFoundException("Work order", workOrderId));
        List<PhotoRef> photos = queries.photos(workOrderId);
        ClosureForm form = new ClosureForm(header, photos(photos, false), photos(photos, true),
                queries.timeline(workOrderId, MAX_EVENTS).stream()
                        .map(ClosureFormService::event).toList(), now);
        return new PrintedForm(header.woNo(), renderer.render(form, company, settings.zone()));
    }

    /** @param woNo used for the file name */
    public record PrintedForm(String woNo, byte[] pdf) {

        @Override
        public boolean equals(Object other) {
            return other instanceof PrintedForm(String otherWoNo, byte[] otherPdf)
                    && Objects.equals(woNo, otherWoNo) && Arrays.equals(pdf, otherPdf);
        }

        @Override
        public int hashCode() {
            return 31 * Objects.hashCode(woNo) + Arrays.hashCode(pdf);
        }

        @Override
        public String toString() {
            return "PrintedForm[woNo=" + woNo + ", pdf=" + pdf.length + " bytes]";
        }
    }

    private List<Photo> photos(List<PhotoRef> photos, boolean evidence) {
        return photos.stream()
                .filter(p -> p.evidence() == evidence)
                .flatMap(p -> thumbnail(p).stream())
                .limit(MAX_PHOTOS)
                .toList();
    }

    private Optional<Photo> thumbnail(PhotoRef ref) {
        return attachments.thumbnail(ref.attachmentId())
                .map(jpeg -> new Photo(jpeg, ref.createdAt()));
    }

    private static Event event(TimelineRow row) {
        return new Event(row.at(), Labels.event(row.eventType()), row.actor(), note(row));
    }

    /** The reason or note given with the change; the level for SLA thresholds. */
    private static String note(TimelineRow row) {
        Map<String, String> details = row.details();
        if (row.eventType().startsWith("SLA_")) {
            return details.containsKey("level") ? "Kademe " + details.get("level") : null;
        }
        if (details.containsKey("holdReason")) {
            String reason = Labels.holdReason(details.get("holdReason"));
            return details.containsKey("note") ? reason + ": " + details.get("note") : reason;
        }
        return Stream.of("reason", "note", "resolutionNote")
                .map(details::get)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null);
    }
}
