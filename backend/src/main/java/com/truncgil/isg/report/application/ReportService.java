package com.truncgil.isg.report.application;

import com.truncgil.isg.media.AttachmentInfo;
import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.media.MediaKind;
import com.truncgil.isg.organization.OrganizationLookup;
import com.truncgil.isg.report.ReportActivity;
import com.truncgil.isg.report.ReportSubmitted;
import com.truncgil.isg.report.application.PlaceResolver.Place;
import com.truncgil.isg.report.application.ReportViews.ReportContext;
import com.truncgil.isg.report.application.ReportViews.ReportDetail;
import com.truncgil.isg.report.application.ReportViews.SubmitResult;
import com.truncgil.isg.report.domain.HazardReport;
import com.truncgil.isg.report.domain.HazardReportRepository;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.application.DocumentNumbers;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.ConflictException;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.locationtech.jts.geom.Point;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Creates hazard reports. The Idempotency-Key sent by the client makes a resend (for example
 * from the offline queue) return the first report instead of saving a second one, even when
 * both requests arrive at the same moment.
 */
@Service
public class ReportService {

    static final String NUMBER_PREFIX = "BLD";
    private static final int MAX_PHOTOS = 5;
    private static final int MAX_VIDEOS = 1;

    private final HazardReportRepository reports;
    private final PlaceResolver places;
    private final OrganizationLookup organization;
    private final Attachments attachments;
    private final DocumentNumbers numbers;
    private final CurrentUserProvider currentUser;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate transactions;
    private final Clock clock;

    ReportService(HazardReportRepository reports, PlaceResolver places,
            OrganizationLookup organization, Attachments attachments, DocumentNumbers numbers,
            CurrentUserProvider currentUser, ApplicationEventPublisher events,
            TransactionTemplate transactions, Clock clock) {
        this.reports = reports;
        this.places = places;
        this.organization = organization;
        this.attachments = attachments;
        this.numbers = numbers;
        this.currentUser = currentUser;
        this.events = events;
        this.transactions = transactions;
        this.clock = clock;
    }

    public SubmitResult submit(UUID idempotencyKey, SubmitReport command) {
        UUID reporterId = currentUser.require().id();
        Optional<SubmitResult> earlier = replay(idempotencyKey, reporterId);
        if (earlier.isPresent()) {
            return earlier.get();
        }
        try {
            return transactions.execute(status -> create(idempotencyKey, reporterId, command));
        } catch (DataIntegrityViolationException ex) {
            // Another request with the same key won the race; answer with its report.
            return replay(idempotencyKey, reporterId).orElseThrow(() -> ex);
        }
    }

    private SubmitResult create(UUID idempotencyKey, UUID reporterId, SubmitReport command) {
        Point position = command.position().toJts();
        Place place = places.resolve(command, position);
        if (command.categoryId() != null && !organization.isActiveCategory(command.categoryId())) {
            throw new BusinessRuleException("INVALID_CATEGORY", "The category is not active.");
        }
        HazardReport report = reports.saveAndFlush(HazardReport.submit(
                new HazardReport.Submission(numbers.next(NUMBER_PREFIX), command.type(),
                        command.description().strip(), command.categoryId(), place.equipmentId(),
                        place.siteId(), place.locationId(), position, command.locationNote(),
                        reporterId, command.source(), idempotencyKey)));
        List<AttachmentInfo> linked =
                attachments.linkToReport(report.getId(), reporterId, command.attachments());
        checkMedia(command, linked);
        events.publishEvent(new ReportSubmitted(report.getId(), report.getReportNo(),
                report.getType().name(), report.getSiteId(), report.getLocationId(),
                report.getCategoryId(), reporterId, clock.instant()));
        events.publishEvent(new ReportActivity(report.getId(), report.getReportNo(), "SUBMIT",
                null, report.getStatus().name(), reporterId,
                Map.of("type", report.getType().name(), "source", report.getSource().name(),
                        "attachments", Integer.toString(linked.size())), clock.instant()));
        return new SubmitResult(ReportDetail.of(report, attachments.forReport(report.getId()),
                ReportContext.NONE), false);
    }

    private static void checkMedia(SubmitReport command, List<AttachmentInfo> linked) {
        long photos = linked.stream().filter(a -> a.kind() == MediaKind.PHOTO).count();
        long videos = linked.size() - photos;
        if (photos > MAX_PHOTOS || videos > MAX_VIDEOS) {
            throw new BusinessRuleException("TOO_MANY_ATTACHMENTS",
                    "A report may have at most " + MAX_PHOTOS + " photos and " + MAX_VIDEOS
                            + " video.");
        }
        if (command.type().photoRequired() && photos == 0) {
            throw new BusinessRuleException("PHOTO_REQUIRED",
                    "Unsafe conditions and faults need at least one photo.");
        }
    }

    private Optional<SubmitResult> replay(UUID idempotencyKey, UUID reporterId) {
        return transactions.execute(status -> reports.findByClientRequestId(idempotencyKey)
                .map(report -> {
                    if (!report.getReporterId().equals(reporterId)) {
                        throw new ConflictException("IDEMPOTENCY_KEY_REUSED",
                                "This Idempotency-Key was used for another report.");
                    }
                    return new SubmitResult(
                            ReportDetail.of(report, attachments.forReport(report.getId()),
                                    ReportContext.NONE), true);
                }));
    }
}
