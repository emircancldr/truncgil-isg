package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.domain.SendResult;

/** Sends notification e-mails. Off unless an SMTP server is configured. */
public interface EmailSender {

    boolean configured();

    SendResult send(String to, String subject, String body);
}
