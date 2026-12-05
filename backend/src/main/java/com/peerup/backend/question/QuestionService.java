package com.peerup.backend.question;

import java.util.List;
import java.util.Set;

import com.peerup.backend.auth.CurrentUser;
import com.peerup.backend.auth.Role;
import com.peerup.backend.catalog.CatalogService;
import com.peerup.backend.mentor.MentorPointEntity;
import com.peerup.backend.mentor.MentorPointRepository;
import com.peerup.backend.notification.NotificationService;
import com.peerup.backend.auth.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class QuestionService {
    private static final Set<String> LESSON_IDS = Set.of("intro", "mean", "spread", "charts");
    private final QuestionRepository repository;
    private final CatalogService catalog;
    private final MentorPointRepository points;
    private final UserRepository users;
    private final NotificationService notifications;

    public QuestionService(QuestionRepository repository, CatalogService catalog, MentorPointRepository points,
            UserRepository users, NotificationService notifications) {
        this.repository = repository;
        this.catalog = catalog;
        this.points = points;
        this.users = users;
        this.notifications = notifications;
    }

    @Transactional
    public QuestionResponse create(String studentId, CreateQuestionRequest request) {
        var hasLesson = request.lesson() != null && !request.lesson().isBlank();
        var hasSection = request.section() != null && !request.section().isBlank();
        if (hasLesson == hasSection) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Укажите один урок или один раздел");
        }
        if (hasLesson && !LESSON_IDS.contains(request.lesson())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Неизвестный урок");
        }
        if (hasSection) {
            catalog.section(request.section());
        }
        var question = new QuestionEntity(studentId, hasLesson ? request.lesson() : null,
            hasSection ? request.section() : null, request.text().strip());
        repository.save(question);
        var context = hasSection ? "по теме " + request.section() : "по уроку " + request.lesson();
        for (var mentor : users.findByRoleInAndActiveTrue(List.of(Role.MENTOR, Role.TEACHER))) {
            if (!mentor.getId().equals(studentId)) {
                notifications.send(mentor.getId(), "QUESTION_CREATED", "Новый вопрос студента",
                    "Поступил вопрос " + context + ".", "/mentor/question/" + question.getId());
            }
        }
        return QuestionResponse.from(question);
    }

    @Transactional(readOnly = true)
    public List<QuestionResponse> byStudent(String studentId) {
        return repository.findByStudentIdOrderByCreatedAtDesc(studentId).stream().map(QuestionResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public QuestionResponse byIdForStudent(String id, String studentId) {
        var question = repository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!question.getStudentId().equals(studentId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return QuestionResponse.from(question);
    }

    @Transactional(readOnly = true)
    public List<QuestionResponse> openForMentor(String mentorId) {
        return repository.findByAnswerIsNullAndStudentIdNotOrderByCreatedAtAsc(mentorId).stream()
            .map(QuestionResponse::from).toList();
    }

    @Transactional
    public QuestionResponse answer(String id, AnswerRequest request, CurrentUser answerer) {
        var question = repository.findForAnswer(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (question.getStudentId().equals(answerer.id())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Нельзя отвечать на собственный вопрос");
        }
        if (question.getAnswer() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "На вопрос уже ответили");
        }
        question.answer(request.answer().strip(), answerer.id());
        repository.save(question);
        if (answerer.role() == Role.MENTOR || answerer.role() == Role.TEACHER) {
            points.save(new MentorPointEntity(question.getId(), answerer.id(), 10));
        }
        notifications.send(question.getStudentId(), "QUESTION_ANSWERED", "На вопрос ответили",
            answerer.displayName() + " ответил на ваш вопрос.", "/question/" + question.getId());
        return QuestionResponse.from(question);
    }

}
