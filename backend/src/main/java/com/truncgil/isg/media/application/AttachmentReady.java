package com.truncgil.isg.media.application;

import java.util.UUID;

/** A photo passed the checks; its thumbnail is produced in the background. */
public record AttachmentReady(UUID attachmentId) {
}
