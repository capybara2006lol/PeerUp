package com.peerup.backend.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

import com.peerup.backend.notification.NotificationService;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final UserRepository users;
    private final AuthSessionRepository sessions;
    private final PasswordEncoder passwords;
    private final NotificationService notifications;

    public AuthService(UserRepository users, AuthSessionRepository sessions, PasswordEncoder passwords,
            NotificationService notifications) {
        this.users = users;
        this.sessions = sessions;
        this.passwords = passwords;
        this.notifications = notifications;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        validatePassword(request.password());
        Role selectedRole = request.selectedRole() == null ? Role.STUDENT : request.selectedRole();
        if (selectedRole != Role.STUDENT && selectedRole != Role.MENTOR && selectedRole != Role.TEACHER) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "При регистрации можно выбрать студента, ментора или преподавателя");
        }
        boolean profileProvided = selectedRole != Role.STUDENT && (request.faculty() != null
            || request.program() != null || request.studyGoal() != null || request.professionalStatus() != null
            || request.expertiseChapters() != null);
        String institution = field(request.institution(), 120, false, "Учебное заведение");
        String faculty = field(request.faculty(), 120, profileProvided, "Факультет");
        String program = field(request.program(), 160, profileProvided, "Направление");
        Integer courseYear = request.courseYear();
        if (courseYear != null && (courseYear < 1 || courseYear > 6))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Курс должен быть от 1 до 6");
        String studyGoal = field(request.studyGoal(), 40, false, "Цель обучения");
        if (studyGoal != null && !List.of("EXAM", "INTERNAL_EXAM", "SKILLS", "REVIEW", "OTHER").contains(studyGoal))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Неизвестная цель обучения");
        String professionalStatus = field(request.professionalStatus(), 40, profileProvided && selectedRole == Role.MENTOR, "Статус");
        if (professionalStatus != null && !List.of("STUDENT", "GRADUATE", "TEACHER").contains(professionalStatus))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Неизвестный статус");
        if (profileProvided && (selectedRole == Role.STUDENT || "STUDENT".equals(professionalStatus)) && courseYear == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Укажите курс");
        String experienceNote = field(request.experienceNote(), 500, false, "Опыт");
        List<Integer> expertise = request.expertiseChapters() == null ? List.of() : request.expertiseChapters();
        if (expertise.size() > 13 || expertise.stream().anyMatch(id -> id == null || id < 1 || id > 13)
                || (profileProvided && selectedRole != Role.STUDENT && expertise.isEmpty()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Выберите главы статистики, в которых можете помочь");
        expertise = expertise.stream().distinct().sorted().toList();
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Этот адрес уже зарегистрирован");
        }
        UserEntity user;
        try {
            var account = new UserEntity(email, request.displayName().strip(),
                passwords.encode(request.password()), Role.STUDENT);
            account.setInstitution(institution);
            account.setFaculty(faculty);
            account.setProgram(program);
            account.setCourseYear(courseYear);
            account.setStudyGoal(studyGoal);
            account.setProfessionalStatus(professionalStatus);
            account.setExperienceNote(experienceNote);
            account.setExpertiseChapters(expertise);
            if (selectedRole != Role.STUDENT) {
                account.setRequestedRole(selectedRole);
                account.setMentorRequestStatus(MentorRequestStatus.PENDING);
            }
            user = users.saveAndFlush(account);
        } catch (DataIntegrityViolationException error) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Этот адрес уже зарегистрирован");
        }
        if (selectedRole != Role.STUDENT) notifyAdminsOfMentorRequest(user);
        return issueSession(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        var user = users.findByEmail(email).orElse(null);
        if (user == null || !user.isActive() || !passwords.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Неверный email или пароль");
        }
        sessions.deleteByExpiresAtBefore(Instant.now());
        return issueSession(user);
    }

    @Transactional(readOnly = true)
    public CurrentUser authenticate(String token) {
        if (token == null || !token.matches("[A-Za-z0-9_-]{43}")) return null;
        var session = sessions.findById(hash(token)).orElse(null);
        if (session == null || !session.getExpiresAt().isAfter(Instant.now())) return null;
        var user = users.findById(session.getUserId()).orElse(null);
        return user != null && user.isActive() ? CurrentUser.from(user) : null;
    }

    @Transactional
    public void logout(String token) {
        if (token != null && token.matches("[A-Za-z0-9_-]{43}")) sessions.deleteById(hash(token));
    }

    @Transactional
    public CurrentUser updateProfile(CurrentUser actor, UpdateProfileRequest request) {
        var name = request.displayName().strip();
        if (name.length() < 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Имя должно содержать не менее двух символов");
        }
        var user = users.findById(actor.id())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        user.setDisplayName(name);
        var education = request.education();
        if (education != null && user.getRole() == Role.STUDENT) {
            user.setInstitution(field(education.institution(), 120, false, "Учебное заведение"));
            user.setFaculty(field(education.faculty(), 120, false, "Факультет"));
            user.setProgram(field(education.program(), 160, false, "Направление"));
            user.setCourseYear(education.courseYear());
            user.setStudyGoal(education.studyGoal());
        }
        return CurrentUser.from(users.save(user));
    }

    @Transactional
    public CurrentUser requestMentorRole(CurrentUser actor) {
        var user = users.findById(actor.id())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (user.getRole() != Role.STUDENT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Заявка доступна только студенту");
        }
        if (user.getMentorRequestStatus() == MentorRequestStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Заявка уже отправлена");
        }
        user.setMentorRequestStatus(MentorRequestStatus.PENDING);
        user.setRequestedRole(Role.MENTOR);
        users.save(user);
        notifyAdminsOfMentorRequest(user);
        return CurrentUser.from(user);
    }

    @Transactional(readOnly = true)
    public List<CurrentUser> users(CurrentUser actor) {
        if (actor.role() != Role.ADMIN && actor.role() != Role.SUPERADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        return users.findAllByOrderByCreatedAtDesc().stream()
            .filter(user -> actor.role() == Role.SUPERADMIN ||
                (user.getRole() != Role.ADMIN && user.getRole() != Role.SUPERADMIN))
            .map(CurrentUser::from).toList();
    }

    @Transactional
    public CurrentUser changeRole(CurrentUser actor, String userId, Role role) {
        if (actor.role() != Role.ADMIN && actor.role() != Role.SUPERADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        var user = users.findById(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Пользователь не найден"));
        if (actor.id().equals(userId) && role != user.getRole()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Нельзя изменить собственную роль");
        }
        if (actor.role() == Role.ADMIN && (role == Role.ADMIN || role == Role.SUPERADMIN ||
                user.getRole() == Role.ADMIN || user.getRole() == Role.SUPERADMIN)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Назначать и изменять администраторов может только суперадмин");
        }
        boolean approvingMentor = user.getRole() == Role.STUDENT
            && user.getMentorRequestStatus() == MentorRequestStatus.PENDING
            && (role == Role.MENTOR || role == Role.TEACHER);
        user.setRole(role);
        if (role != Role.STUDENT) {
            user.setMentorRequestStatus(null);
            user.setRequestedRole(null);
        }
        users.save(user);
        if (approvingMentor) {
            notifications.send(userId, "MENTOR_APPROVED", "Заявка одобрена",
                "Теперь вы можете отвечать на вопросы студентов.", "/mentor");
        }
        return CurrentUser.from(user);
    }

    @Transactional
    public CurrentUser rejectMentorRequest(CurrentUser actor, String userId) {
        if (actor.role() != Role.ADMIN && actor.role() != Role.SUPERADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        var user = users.findById(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Пользователь не найден"));
        if (user.getRole() != Role.STUDENT || user.getMentorRequestStatus() != MentorRequestStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Нет ожидающей заявки ментора");
        }
        user.setMentorRequestStatus(MentorRequestStatus.REJECTED);
        users.save(user);
        notifications.send(userId, "MENTOR_REJECTED", "Заявка не одобрена",
            "Вы можете подать новую заявку в профиле.", "/profile");
        return CurrentUser.from(user);
    }

    private void notifyAdminsOfMentorRequest(UserEntity applicant) {
        for (var admin : users.findByRoleInAndActiveTrue(List.of(Role.ADMIN, Role.SUPERADMIN))) {
            boolean teacher = applicant.getRequestedRole() == Role.TEACHER;
            notifications.send(admin.getId(), "MENTOR_APPLICATION",
                teacher ? "Новая заявка преподавателя" : "Новая заявка ментора",
                applicant.getDisplayName() + (teacher ? " хочет стать преподавателем." : " хочет стать ментором."),
                "/admin/mentors");
        }
    }

    private static String field(String value, int maxLength, boolean required, String label) {
        String cleaned = value == null ? "" : value.strip();
        if (cleaned.length() > maxLength || (required && cleaned.length() < 2))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Проверьте поле: " + label);
        return cleaned.isEmpty() ? null : cleaned;
    }

    private AuthResponse issueSession(UserEntity user) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Instant expiresAt = Instant.now().plus(5, ChronoUnit.DAYS);
        sessions.save(new AuthSessionEntity(hash(token), user.getId(), expiresAt));
        return new AuthResponse(token, CurrentUser.from(user), expiresAt);
    }

    private static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    static void validatePassword(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Пароль слишком длинный");
        }
    }

    static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 unavailable", error);
        }
    }
}
