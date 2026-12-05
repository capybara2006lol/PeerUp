package com.peerup.backend.mentor;

import java.util.Comparator;
import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import com.peerup.backend.auth.Role;
import com.peerup.backend.auth.UserEntity;
import com.peerup.backend.auth.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MentorScoreService {
    private final UserRepository users;
    private final MentorPointRepository points;
    private final MentorReviewRepository reviews;

    public MentorScoreService(UserRepository users, MentorPointRepository points, MentorReviewRepository reviews) {
        this.users = users;
        this.points = points;
        this.reviews = reviews;
    }

    @Transactional(readOnly = true)
    public List<MentorScore> leaderboard() {
        return users.findByRoleInAndActiveTrue(List.of(Role.MENTOR, Role.TEACHER)).stream()
            .map(this::score)
            .sorted(Comparator.comparingLong(MentorScore::points).reversed()
                .thenComparing(MentorScore::displayName))
            .toList();
    }

    @Transactional(readOnly = true)
    public MentorScore mine(CurrentUser user) {
        return score(users.findById(user.id()).orElseThrow());
    }

    MentorScore score(UserEntity user) {
        Double average = reviews.averageByMentorId(user.getId());
        return new MentorScore(user.getId(), user.getDisplayName(), user.getRole(),
            points.countByMentorId(user.getId()), points.totalByMentorId(user.getId()),
            average == null ? null : Math.round(average * 10) / 10.0, reviews.countByMentorId(user.getId()),
            user.getExpertiseChapters());
    }
}
