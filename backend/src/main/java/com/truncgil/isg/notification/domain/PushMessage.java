package com.truncgil.isg.notification.domain;

import java.util.Map;

/**
 * One push message for one device.
 *
 * @param data values the app uses to open the right screen, such as {@code workOrderId}
 */
public record PushMessage(Platform platform, String token, String title, String body,
        Map<String, String> data) {

    public PushMessage {
        data = Map.copyOf(data);
    }
}
