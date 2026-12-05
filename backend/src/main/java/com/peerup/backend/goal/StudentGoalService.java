package com.peerup.backend.goal;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.peerup.backend.catalog.CatalogSection;
import com.peerup.backend.catalog.CatalogService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class StudentGoalService {
    private final StudentGoalRepository goals;
    private final StudentGoalTopicRepository topics;
    private final CatalogService catalog;

    public StudentGoalService(StudentGoalRepository goals, StudentGoalTopicRepository topics, CatalogService catalog) {
        this.goals = goals;
        this.topics = topics;
        this.catalog = catalog;
    }

    @Transactional(readOnly = true)
    public List<GoalResponse> list(String studentId) {
        var sections = sectionMap();
        return goals.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
            .map(goal -> response(goal, sections)).toList();
    }

    @Transactional(readOnly = true)
    public GoalResponse get(String studentId, String id) {
        return response(ownGoal(studentId, id), sectionMap());
    }

    @Transactional
    public GoalResponse create(String studentId, CreateGoalRequest input) {
        if (input == null || input.goalType() == null) throw bad("Выберите цель");
        if (!"statistics".equals(input.subjectId())) throw bad("Выберите доступный предмет");
        String title = input.title() == null || input.title().isBlank()
            ? defaultTitle(input.goalType()) : input.title().strip();
        if (title.length() > 120) throw bad("Название слишком длинное");
        if (input.sectionNumbers() == null || input.sectionNumbers().isEmpty()
                || input.sectionNumbers().size() > 100) throw bad("Выберите от 1 до 100 тем");
        var sections = sectionMap();
        var selected = new LinkedHashSet<String>();
        for (String number : input.sectionNumbers()) {
            if (number == null || !sections.containsKey(number)) throw bad("Выбрана неизвестная тема");
            selected.add(number);
        }
        var goal = goals.saveAndFlush(new StudentGoalEntity(studentId, input.goalType(),
            input.subjectId(), title, input.targetDate()));
        int position = 0;
        for (String number : selected) topics.save(new StudentGoalTopicEntity(goal.getId(), number, position++));
        topics.flush();
        return response(goal, sections);
    }

    @Transactional
    public GoalResponse setTopic(String studentId, String id, String sectionNumber, SetGoalTopicRequest input) {
        var goal = ownGoal(studentId, id);
        if (goal.getArchivedAt() != null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Цель в архиве");
        if (input == null || input.completed() == null) throw bad("Укажите состояние темы");
        var topic = topics.findByGoalIdAndSectionNumber(id, sectionNumber)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Тема не входит в план"));
        if ((topic.getCompletedAt() != null) != input.completed()) {
            topic.setCompleted(input.completed());
            topics.saveAndFlush(topic);
        }
        return response(goal, sectionMap());
    }

    @Transactional
    public GoalResponse archive(String studentId, String id) {
        var goal = ownGoal(studentId, id);
        if (goal.getArchivedAt() == null) {
            goal.archive();
            goals.saveAndFlush(goal);
        }
        return response(goal, sectionMap());
    }

    @Transactional
    public GoalResponse restore(String studentId, String id) {
        var goal = ownGoal(studentId, id);
        if (goal.getArchivedAt() != null) {
            goal.restore();
            goals.saveAndFlush(goal);
        }
        return response(goal, sectionMap());
    }

    private StudentGoalEntity ownGoal(String studentId, String id) {
        return goals.findById(id).filter(goal -> goal.getStudentId().equals(studentId))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Цель не найдена"));
    }

    private GoalResponse response(StudentGoalEntity goal, Map<String, CatalogSection> sections) {
        List<GoalTopicResponse> plan = topics.findByGoalIdOrderByPositionAsc(goal.getId()).stream().map(topic -> {
            var section = sections.get(topic.getSectionNumber());
            return new GoalTopicResponse(topic.getSectionNumber(), section.title(),
                section.chapterId(), topic.getCompletedAt());
        }).toList();
        int completed = (int) plan.stream().filter(topic -> topic.completedAt() != null).count();
        return new GoalResponse(goal.getId(), goal.getGoalType(), goal.getSubjectId(), goal.getTitle(),
            goal.getTargetDate(), goal.getCreatedAt(), goal.getArchivedAt(), completed, plan.size(), plan);
    }

    private Map<String, CatalogSection> sectionMap() {
        return catalog.chapters().stream().flatMap(chapter -> chapter.sections().stream())
            .collect(Collectors.toMap(CatalogSection::number, Function.identity()));
    }

    private String defaultTitle(GoalType type) {
        return switch (type) {
            case SUBJECT_EXAM -> "Подготовка к экзамену";
            case INTERNAL_EXAM -> "Подготовка к внутреннему экзамену";
            case SKILL_BUILDING -> "Развитие навыков";
            case TOPIC_REVIEW -> "Повторение тем";
        };
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
