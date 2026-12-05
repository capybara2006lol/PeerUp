package com.peerup.backend.auth;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PasswordRecovery {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final long TTL = 1800;
    private final UserRepository users;
    private final AuthSessionRepository sessions;
    private final PasswordEncoder passwords;
    private final ObjectProvider<JavaMailSender> mail;
    private final ApplicationEventPublisher events;
    private final String from;

    PasswordRecovery(UserRepository users, AuthSessionRepository sessions, PasswordEncoder passwords,
            ObjectProvider<JavaMailSender> mail, ApplicationEventPublisher events,
            @Value("${peerup.recovery.from:}") String from) {
        this.users=users;
        this.sessions=sessions;
        this.passwords=passwords;
        this.mail=mail;
        this.events=events;
        this.from=from;
    }

    @Transactional
    public void request(String email) {
        if (from.isBlank() || mail.getIfAvailable() == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Восстановление временно недоступно.");
        }
        var user=users.findOneByEmail(email.strip().toLowerCase(Locale.ROOT)).orElse(null);
        var now=Instant.now();
        if (user == null || !user.isActive() || (user.getResetExpiresAt() != null
                && user.getResetExpiresAt().isAfter(now.plusSeconds(TTL-60)))) return;
        var bytes=new byte[32];
        RANDOM.nextBytes(bytes);
        String token=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        user.issueReset(AuthService.hash(token), now.plusSeconds(TTL));
        events.publishEvent(new Delivery(user.getEmail(), token));
    }

    @Transactional
    public void reset(String token, String password) {
        AuthService.validatePassword(password);
        var user=users.findByResetHash(AuthService.hash(token)).orElse(null);
        if (user == null || !user.isActive() || !user.getResetExpiresAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ссылка недействительна или устарела.");
        }
        user.finishReset(passwords.encode(password));
        sessions.deleteByUserId(user.getId());
    }

    static final class Delivery {
        final String email, token;
        Delivery(String email, String token) { this.email=email; this.token=token; }
    }

    @Async
    @TransactionalEventListener
    public void deliver(Delivery event) {
        var message=new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(event.email);
        message.setSubject("PeerUp — восстановление пароля");
        message.setText("Ссылка действует 30 минут. Если вы не запрашивали смену пароля, пропустите письмо.\n"
            + "https://peerup.uz/reset-password#token=" + event.token);
        try { mail.getObject().send(message); }
        catch (org.springframework.mail.MailException e) {
            org.slf4j.LoggerFactory.getLogger(PasswordRecovery.class).error("Recovery email delivery failed");
        }
    }
}

@Configuration
@EnableAsync
class RecoveryMailConfiguration {}
