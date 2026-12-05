package com.peerup.backend.goal;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentGoalTopicRepository extends JpaRepository<StudentGoalTopicEntity, String> {
    List<StudentGoalTopicEntity> findByGoalIdOrderByPositionAsc(String goalId);
    Optional<StudentGoalTopicEntity> findByGoalIdAndSectionNumber(String goalId, String sectionNumber);
}
