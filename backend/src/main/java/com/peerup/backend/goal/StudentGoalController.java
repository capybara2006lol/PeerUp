package com.peerup.backend.goal;

import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class StudentGoalController {
    private final StudentGoalService goals;

    public StudentGoalController(StudentGoalService goals) { this.goals = goals; }

    @GetMapping("/api/v1/goals")
    public List<GoalResponse> list(@AuthenticationPrincipal CurrentUser student) {
        return goals.list(student.id());
    }

    @GetMapping("/api/v1/goals/{id}")
    public GoalResponse get(@AuthenticationPrincipal CurrentUser student, @PathVariable String id) {
        return goals.get(student.id(), id);
    }

    @PostMapping("/api/v1/goals")
    @ResponseStatus(HttpStatus.CREATED)
    public GoalResponse create(@AuthenticationPrincipal CurrentUser student, @RequestBody CreateGoalRequest input) {
        return goals.create(student.id(), input);
    }

    @PutMapping("/api/v1/goals/{id}/topics/{sectionNumber}")
    public GoalResponse setTopic(@AuthenticationPrincipal CurrentUser student, @PathVariable String id,
            @PathVariable String sectionNumber, @RequestBody SetGoalTopicRequest input) {
        return goals.setTopic(student.id(), id, sectionNumber, input);
    }

    @PostMapping("/api/v1/goals/{id}/archive")
    public GoalResponse archive(@AuthenticationPrincipal CurrentUser student, @PathVariable String id) {
        return goals.archive(student.id(), id);
    }

    @PostMapping("/api/v1/goals/{id}/restore")
    public GoalResponse restore(@AuthenticationPrincipal CurrentUser student, @PathVariable String id) {
        return goals.restore(student.id(), id);
    }
}
