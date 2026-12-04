package com.truncgil.isg.media.application;

import com.truncgil.isg.media.MediaKind;
import com.truncgil.isg.media.application.MediaCommands.AttachmentView;
import com.truncgil.isg.media.application.MediaCommands.RequestUpload;
import com.truncgil.isg.media.application.MediaCommands.UploadTicket;
import com.truncgil.isg.media.domain.Attachment;
import com.truncgil.isg.media.domain.AttachmentPurpose;
import com.truncgil.isg.media.domain.AttachmentRepository;
import com.truncgil.isg.media.domain.AttachmentStatus;
import com.truncgil.isg.media.domain.MediaRules;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.time.Clock;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Direct uploads to object storage: the server hands out a signed address, the client uploads,
 * then the server checks the file ({@link UploadVerifier}). Users only see their own uploads
 * here; linked files are shown through the report or work order they belong to.
 */
@Service
@Transactional
public class UploadService {

    static final Duration SIGNED_URL_VALIDITY = Duration.ofMinutes(5);

    private final AttachmentRepository attachments;
    private final ObjectStorage storage;
    private final UploadVerifier verifier;
    private final CurrentUserProvider currentUser;
    private final Clock clock;

    UploadService(AttachmentRepository attachments, ObjectStorage storage,
            UploadVerifier verifier, CurrentUserProvider currentUser, Clock clock) {
        this.attachments = attachments;
        this.storage = storage;
        this.verifier = verifier;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    public UploadTicket requestUpload(RequestUpload command) {
        CurrentUser user = currentUser.require();
        if (command.purpose() == AttachmentPurpose.EVIDENCE && !user.has("workorder.work")) {
            throw new AccessDeniedException("Only unit staff upload repair evidence");
        }
        MediaKind kind = MediaRules.kindOf(command.contentType())
                .orElseThrow(() -> new BusinessRuleException("UNSUPPORTED_MEDIA_TYPE",
                        "Upload a JPEG or PNG photo, or an MP4 or QuickTime video."));
        if (command.sizeBytes() > MediaRules.maxBytes(kind)) {
            throw new BusinessRuleException("FILE_TOO_LARGE", "The file may be at most "
                    + MediaRules.maxBytes(kind) / (1024 * 1024) + " MB.");
        }
        if (attachments.countByUploadedByAndStatusNot(user.id(), AttachmentStatus.LINKED)
                >= MediaRules.MAX_UNLINKED_PER_USER) {
            throw new BusinessRuleException("TOO_MANY_PENDING_UPLOADS",
                    "Send your report with the files already uploaded before adding more.");
        }
        Attachment attachment = attachments.save(Attachment.pending(command.purpose(),
                command.contentType(), command.sizeBytes(), user.id(), clock.instant()));
        return new UploadTicket(attachment.getId(),
                storage.presignUpload(attachment.getStorageKey(), command.contentType(),
                        command.sizeBytes(), SIGNED_URL_VALIDITY),
                "PUT", Map.of("Content-Type", command.contentType()),
                clock.instant().plus(SIGNED_URL_VALIDITY));
    }

    /** Checks the uploaded file. Calling it again after success returns the same result. */
    public AttachmentView complete(UUID id) {
        Attachment attachment = own(id);
        if (attachment.getStatus() == AttachmentStatus.PENDING) {
            verifier.verify(attachment);
        }
        return view(attachment);
    }

    @Transactional(readOnly = true)
    public AttachmentView get(UUID id) {
        return view(own(id));
    }

    private Attachment own(UUID id) {
        UUID userId = currentUser.require().id();
        return attachments.findById(id)
                .filter(a -> a.getUploadedBy().equals(userId))
                .orElseThrow(() -> new NotFoundException("Attachment", id));
    }

    private AttachmentView view(Attachment a) {
        boolean checked = a.getStatus() != AttachmentStatus.PENDING;
        return new AttachmentView(a.getId(), a.getPurpose(), a.getStatus().name(),
                a.getMimeType(), a.getSizeBytes(), a.getDurationSec(), a.getSha256(),
                checked ? storage.presignDownload(a.getStorageKey(), SIGNED_URL_VALIDITY) : null,
                a.getThumbnailKey() == null ? null
                        : storage.presignDownload(a.getThumbnailKey(), SIGNED_URL_VALIDITY),
                a.getCreatedAt());
    }
}
