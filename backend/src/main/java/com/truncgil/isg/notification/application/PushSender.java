package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.domain.Platform;
import com.truncgil.isg.notification.domain.PushMessage;
import com.truncgil.isg.notification.domain.SendResult;

/** Sends push messages to one platform (APNs for iOS, FCM for Android). */
public interface PushSender {

    Platform platform();

    /** False when the provider keys are missing; deliveries are then skipped. */
    boolean configured();

    SendResult send(PushMessage message);
}
