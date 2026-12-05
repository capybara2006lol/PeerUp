package com.peerup.backend.mentor;

import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MentorScoreController {
    private final MentorScoreService scores;

    public MentorScoreController(MentorScoreService scores) {
        this.scores = scores;
    }

    @GetMapping("/api/v1/mentors/leaderboard")
    public List<MentorScore> leaderboard() {
        return scores.leaderboard();
    }

    @GetMapping("/api/v1/mentor/score")
    public MentorScore mine(@AuthenticationPrincipal CurrentUser user) {
        return scores.mine(user);
    }
}
