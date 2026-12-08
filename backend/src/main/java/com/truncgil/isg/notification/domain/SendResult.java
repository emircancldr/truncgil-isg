package com.truncgil.isg.notification.domain;

/** What happened to one push or e-mail delivery attempt. */
public sealed interface SendResult {

    /** The provider accepted the message. */
    record Sent() implements SendResult {
    }

    /** A temporary problem, such as a timeout or rate limit; try again later. */
    record Retry(String error) implements SendResult {
    }

    /** The provider refused the target for good, for example an unregistered push token. */
    record Rejected(String error) implements SendResult {
    }

    /** The channel is not configured on this server, so nothing was sent. */
    record Skipped(String reason) implements SendResult {
    }
}
