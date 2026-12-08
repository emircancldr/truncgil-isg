package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.domain.Platform;
import java.time.Instant;
import java.util.UUID;

/** Devices that receive push notifications. Implemented with SQL. */
public interface DeviceStore {

    /**
     * Registers the push token for the user. A token that was registered before, possibly by
     * someone else on a shared phone, moves to this user.
     */
    DeviceView register(UUID userId, Platform platform, String pushToken, String appVersion,
            Instant now);

    /** @return false when the device does not belong to the user */
    boolean remove(UUID userId, UUID deviceId);

    /** Forgets a device whose token the push provider no longer accepts. */
    void removeById(UUID deviceId);

    /** A registered device; the push token itself is never returned. */
    record DeviceView(UUID id, Platform platform, String appVersion, Instant lastSeenAt) {
    }
}
