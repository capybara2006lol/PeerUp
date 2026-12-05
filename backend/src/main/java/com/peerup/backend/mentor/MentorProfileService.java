package com.peerup.backend.mentor;

import java.net.URI;
import java.time.Year;
import java.util.ArrayList;
import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import com.peerup.backend.auth.Role;
import com.peerup.backend.auth.UserEntity;
import com.peerup.backend.auth.UserRepository;
import com.peerup.backend.booking.LessonRequestRepository;
import com.peerup.backend.notification.NotificationService;
import com.peerup.backend.question.QuestionRepository;
import com.peerup.backend.schedule.SlotBookingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MentorProfileService {
    private final UserRepository users;
    private final MentorProfileRepository profiles;
    private final MentorProfileItemRepository items;
    private final MentorReviewRepository reviews;
    private final MentorScoreService scores;
    private final QuestionRepository questions;
    private final LessonRequestRepository lessons;
    private final SlotBookingRepository slotBookings;
    private final NotificationService notifications;

    public MentorProfileService(UserRepository users, MentorProfileRepository profiles,
            MentorProfileItemRepository items, MentorReviewRepository reviews, MentorScoreService scores,
            QuestionRepository questions, LessonRequestRepository lessons, SlotBookingRepository slotBookings,
            NotificationService notifications) {
        this.users = users;
        this.profiles = profiles;
        this.items = items;
        this.reviews = reviews;
        this.scores = scores;
        this.questions = questions;
        this.lessons = lessons;
        this.slotBookings = slotBookings;
        this.notifications = notifications;
    }

    @Transactional(readOnly = true)
    public MentorProfileResponse get(String mentorId, CurrentUser viewer) {
        UserEntity mentor = mentor(mentorId);
        var published = profiles.findById(mentorId);
        String bio = published.map(MentorProfileEntity::getBio).orElse("");
        var savedItems = items.findByMentorIdOrderBySortOrderAsc(mentorId);
        var savedReviews = reviews.findByMentorIdOrderByCreatedAtDesc(mentorId);
        var reviewRows = savedReviews.stream().map(review -> new MentorProfileResponse.Review(
            review.getStudentId(), users.findById(review.getStudentId())
                .map(UserEntity::getDisplayName).orElse("Студент"),
            review.getRating(), review.getText(), review.getCreatedAt())).toList();
        var score = scores.score(mentor);
        MentorProfileResponse.Review myReview = viewer == null ? null : reviewRows.stream()
            .filter(review -> review.studentId().equals(viewer.id())).findFirst().orElse(null);
        return new MentorProfileResponse(mentorId, mentor.getDisplayName(), mentor.getRole().name(),
            published.map(MentorProfileEntity::getLanguages).orElse(""), bio,
            savedItems.stream().filter(item -> item.getItemType().equals("ACHIEVEMENT")).map(this::item).toList(),
            savedItems.stream().filter(item -> item.getItemType().equals("CERTIFICATE")).map(this::item).toList(),
            score.points(), score.answersCount(), score.averageRating(), score.reviewCount(),
            reviewRows, viewer != null && viewer.role() == Role.STUDENT && eligible(viewer.id(), mentorId), myReview,
            mentor.getExpertiseChapters());
    }

    @Transactional
    public MentorProfileResponse update(CurrentUser actor, UpdateMentorProfileRequest request) {
        if (actor.role() != Role.MENTOR && actor.role() != Role.TEACHER)
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (request == null || request.bio() == null || request.bio().strip().length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Био не должно быть длиннее 2000 символов");
        }
        String bio = request.bio().strip();
        var achievements = validatedItems(request.achievements());
        var certificates = validatedItems(request.certificates());
        if (achievements.size() > 12 || certificates.size() > 12) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Не больше 12 записей в каждом разделе");
        }
        var owner = users.findById(actor.id()).orElseThrow();
        var expertise = request.expertiseChapters() == null ? owner.getExpertiseChapters() : request.expertiseChapters();
        if (expertise.size() > 13 || expertise.stream().anyMatch(id -> id == null || id < 1 || id > 13))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Проверьте выбранные главы статистики");
        owner.setExpertiseChapters(expertise);
        users.save(owner);
        var profile = profiles.findById(actor.id()).orElseGet(() -> new MentorProfileEntity(actor.id(), ""));
        if (request.languages() != null) {
            if (request.languages().length() > 160) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            profile.setLanguages(request.languages().strip());
        }
        profile.setBio(bio);
        profiles.saveAndFlush(profile);
        items.deleteByMentorId(actor.id());
        var next = new ArrayList<MentorProfileItemEntity>();
        int index = 0;
        for (var value : achievements) next.add(new MentorProfileItemEntity(actor.id(), "ACHIEVEMENT",
            value.title(), value.organization(), value.year(), value.url(), index++));
        for (var value : certificates) next.add(new MentorProfileItemEntity(actor.id(), "CERTIFICATE",
            value.title(), value.organization(), value.year(), value.url(), index++));
        items.saveAllAndFlush(next);
        return get(actor.id(), actor);
    }

    @Transactional
    public MentorProfileResponse review(String mentorId, CurrentUser actor, SaveMentorReviewRequest request) {
        if (actor.role() != Role.STUDENT) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        mentor(mentorId);
        if (!eligible(actor.id(), mentorId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Отзыв доступен после ответа ментора или прошедшего урока");
        }
        if (request == null || request.rating() == null || request.rating() < 1 || request.rating() > 5
                || request.text() == null || request.text().strip().length() < 10
                || request.text().strip().length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Укажите оценку от 1 до 5 и отзыв от 10 до 2000 символов");
        }
        // Serialize reviews for this mentor so two concurrent submissions cannot create duplicates.
        users.findForReview(mentorId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var existing = reviews.findByMentorIdAndStudentId(mentorId, actor.id());
        var review = existing.orElseGet(() -> new MentorReviewEntity(mentorId, actor.id(), request.rating(), request.text().strip()));
        review.update(request.rating(), request.text().strip());
        reviews.saveAndFlush(review);
        if (existing.isEmpty()) {
            notifications.send(mentorId, "MENTOR_REVIEW", "Новый отзыв",
                actor.displayName() + " оставил отзыв о вашей работе.", "/mentors/" + mentorId);
        }
        return get(mentorId, actor);
    }

    private boolean eligible(String studentId, String mentorId) {
        return questions.existsByStudentIdAndAnsweredByUserIdAndAnswerIsNotNull(studentId, mentorId)
            || lessons.existsByStudentIdAndMentorIdAndCompletedAtIsNotNull(studentId, mentorId)
            || slotBookings.studentCompletedWithMentor(studentId, mentorId);
    }

    private UserEntity mentor(String id) {
        return users.findById(id).filter(user -> user.isActive()
                && (user.getRole() == Role.MENTOR || user.getRole() == Role.TEACHER))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ментор не найден"));
    }

    private MentorProfileItemInput item(MentorProfileItemEntity saved) {
        return new MentorProfileItemInput(saved.getTitle(), saved.getOrganization(), saved.getYear(), saved.getUrl());
    }

    private List<MentorProfileItemInput> validatedItems(List<MentorProfileItemInput> values) {
        if (values == null) return List.of();
        if (values.size() > 12) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Слишком много записей");
        var result = new ArrayList<MentorProfileItemInput>();
        for (var value : values) {
            if (value == null || value.title() == null || value.title().strip().length() < 2
                    || value.title().strip().length() > 160) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Название должно содержать от 2 до 160 символов");
            }
            String organization = value.organization() == null ? "" : value.organization().strip();
            String url = value.url() == null ? "" : value.url().strip();
            if (organization.length() > 160 || url.length() > 500 ||
                    (value.year() != null && (value.year() < 1900 || value.year() > Year.now().getValue() + 1))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Проверьте организацию, год и ссылку");
            }
            if (!url.isEmpty()) {
                try {
                    URI address = URI.create(url);
                    if (!"https".equalsIgnoreCase(address.getScheme()) || address.getHost() == null) {
                        throw new IllegalArgumentException();
                    }
                } catch (IllegalArgumentException error) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ссылка должна начинаться с https://");
                }
            }
            result.add(new MentorProfileItemInput(value.title().strip(), organization,
                value.year(), url));
        }
        return result;
    }
}
