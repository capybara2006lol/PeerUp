package com.peerup.backend.goal;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentGoalRepository extends JpaRepository<StudentGoalEntity, String> {
    List<StudentGoalEntity> findByStudentIdOrderByCreatedAtDesc(String studentId);
}
