package com.peerup.backend.goal;

import java.time.LocalDate;
import java.util.List;

public record CreateGoalRequest(GoalType goalType, String subjectId, String title,
        LocalDate targetDate, List<String> sectionNumbers) {
}
