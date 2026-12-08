package com.truncgil.isg.notification.domain;

/** Where a device runs. Web clients get notifications over the SSE stream, not push. */
public enum Platform {
    IOS,
    ANDROID,
    WEB
}
