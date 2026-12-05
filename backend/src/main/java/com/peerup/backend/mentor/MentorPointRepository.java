package com.peerup.backend.mentor;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MentorPointRepository extends JpaRepository<MentorPointEntity, String> {
    long countByMentorId(String mentorId);

    @Query("select coalesce(sum(entry.points), 0) from MentorPointEntity entry where entry.mentorId = :mentorId")
    long totalByMentorId(@Param("mentorId") String mentorId);
}
