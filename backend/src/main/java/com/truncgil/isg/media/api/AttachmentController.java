package com.truncgil.isg.media.api;

import com.truncgil.isg.media.application.MediaCommands.AttachmentView;
import com.truncgil.isg.media.application.MediaCommands.RequestUpload;
import com.truncgil.isg.media.application.MediaCommands.UploadTicket;
import com.truncgil.isg.media.application.UploadService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Direct uploads to object storage with signed addresses. */
@RestController
@RequestMapping("/api/v1/attachments")
@Tag(name = "Attachments")
class AttachmentController {

    private final UploadService uploads;

    AttachmentController(UploadService uploads) {
        this.uploads = uploads;
    }

    @PostMapping("/upload-url")
    @Operation(operationId = "requestUpload",
            summary = "Get a signed address for one upload, valid for 5 minutes",
            description = "Photos: JPEG or PNG up to 10 MB. Videos: MP4 or MOV up to 50 MB "
                    + "and 30 seconds.")
    UploadTicket requestUpload(@Valid @RequestBody RequestUpload command) {
        return uploads.requestUpload(command);
    }

    @PostMapping("/{id}/complete")
    @Operation(operationId = "completeUpload", summary = "Check the uploaded file",
            description = "Verifies the real file type, removes location metadata from photos "
                    + "and records the SHA-256 hash. The thumbnail follows in the background.")
    AttachmentView complete(@PathVariable UUID id) {
        return uploads.complete(id);
    }

    @GetMapping("/{id}")
    @Operation(operationId = "getAttachment",
            summary = "An own upload with signed download addresses")
    AttachmentView get(@PathVariable UUID id) {
        return uploads.get(id);
    }
}
