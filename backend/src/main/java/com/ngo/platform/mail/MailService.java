package com.ngo.platform.mail;

import com.ngo.platform.config.AppProperties;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.context.Context;

import java.util.Locale;

/**
 * Transactional email. Sending is asynchronous and failure is non-fatal: when SMTP is not
 * configured the message content is logged (never secrets — only links that are single-use and
 * expire) so local development does not need a mail server.
 */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final JavaMailSender mailSender;
    private final org.thymeleaf.spring6.SpringTemplateEngine templateEngine;
    private final AppProperties properties;

    public MailService(JavaMailSender mailSender,
                       org.thymeleaf.spring6.SpringTemplateEngine templateEngine,
                       AppProperties properties) {
        this.mailSender = mailSender;
        this.templateEngine = templateEngine;
        this.properties = properties;
    }

    @Async
    public void sendPasswordReset(String to, String firstName, String resetLink) {
        // org.thymeleaf.context.Context is final, so it cannot be extended by a double-brace
        // initialiser; build it and set the variables explicitly.
        Context context = new Context(Locale.ENGLISH);
        context.setVariable("firstName", firstName);
        context.setVariable("link", resetLink);
        context.setVariable("siteName", properties.name());
        context.setVariable("expiryMinutes", 30);
        send(to, "Reset your password", "email/password-reset", context);
    }

    @Async
    public void sendInvitation(String to, String firstName, String inviteLink) {
        Context context = new Context(Locale.ENGLISH);
        context.setVariable("firstName", firstName);
        context.setVariable("link", inviteLink);
        context.setVariable("siteName", properties.name());
        context.setVariable("expiryHours", 72);
        send(to, "You have been invited to the admin panel", "email/invitation", context);
    }

    @Async
    public void sendInquiryAcknowledgement(String to, String fullName, String subject) {
        Context context = new Context(Locale.ENGLISH);
        context.setVariable("fullName", fullName);
        context.setVariable("subject", subject);
        context.setVariable("siteName", properties.name());
        send(to, "We received your message", "email/inquiry-acknowledgement", context);
    }

    private void send(String to, String subject, String template, Context context) {
        String html = templateEngine.process(template, context);
        if (!properties.mail().enabled()) {
            log.info("Mail disabled; would send '{}' to {} (template {})", subject, to, template);
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(properties.mail().from());
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
        } catch (MessagingException | RuntimeException ex) {
            log.error("Failed to send '{}' email to {}", subject, to, ex);
        }
    }
}
