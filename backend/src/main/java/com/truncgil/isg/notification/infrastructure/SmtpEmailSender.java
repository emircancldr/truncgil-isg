package com.truncgil.isg.notification.infrastructure;

import com.truncgil.isg.notification.application.EmailSender;
import com.truncgil.isg.notification.domain.SendResult;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/**
 * Notification e-mails over SMTP. Spring Boot creates the mail sender only when
 * {@code spring.mail.host} is set; e-mails are also off until the system setting
 * {@code notification.email.enabled} is turned on.
 */
@Component
class SmtpEmailSender implements EmailSender {

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String from;

    SmtpEmailSender(ObjectProvider<JavaMailSender> mailSender, NotificationProperties properties) {
        this.mailSender = mailSender;
        this.from = properties.mail().from();
    }

    @Override
    public boolean configured() {
        return mailSender.getIfAvailable() != null;
    }

    @Override
    public SendResult send(String to, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        try {
            mailSender.getObject().send(message);
            return new SendResult.Sent();
        } catch (MailException ex) {
            return new SendResult.Retry("SMTP: " + ex.getMessage());
        }
    }
}
