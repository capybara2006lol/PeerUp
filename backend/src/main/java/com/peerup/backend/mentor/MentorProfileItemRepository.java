package com.peerup.backend.mentor;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MentorProfileItemRepository extends JpaRepository<MentorProfileItemEntity, String> {
    List<MentorProfileItemEntity> findByMentorIdOrderBySortOrderAsc(String mentorId);
    void deleteByMentorId(String mentorId);
}
