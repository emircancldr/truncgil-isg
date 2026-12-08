package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.application.DeviceStore.DeviceView;
import com.truncgil.isg.notification.domain.Platform;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.time.Clock;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Push token registration of the signed-in user's devices. Apps register after login and when
 * the platform issues a new token, and remove the device on logout.
 */
@Service
@Transactional
public class DeviceService {

    private final DeviceStore devices;
    private final CurrentUserProvider currentUser;
    private final Clock clock;

    DeviceService(DeviceStore devices, CurrentUserProvider currentUser, Clock clock) {
        this.devices = devices;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    public DeviceView register(Platform platform, String pushToken, String appVersion) {
        return devices.register(currentUser.require().id(), platform, pushToken.strip(),
                appVersion, clock.instant());
    }

    public void remove(UUID deviceId) {
        if (!devices.remove(currentUser.require().id(), deviceId)) {
            throw new NotFoundException("Device", deviceId);
        }
    }
}
