package com.truncgil.isg.media.domain;

/**
 * PENDING: the upload address was handed out. READY: the file was uploaded and checked.
 * LINKED: the file belongs to a report or work order. Files that never get linked are deleted
 * after 24 hours.
 */
public enum AttachmentStatus {
    PENDING,
    READY,
    LINKED
}
