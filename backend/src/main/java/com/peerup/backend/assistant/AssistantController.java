package com.peerup.backend.assistant;

import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/assistant")
public class AssistantController {
    private final AssistantService assistant;

    public AssistantController(AssistantService assistant) { this.assistant = assistant; }

    public record Turn(String role, String content) {}
    public record ChatRequest(String message, String language, String path, String sectionNumber,
                              List<Turn> history) {}
    public record Source(String title, String path, String detail) {}
    public record ChatResponse(String answer, List<Source> sources) {}

    @PostMapping("/chat")
    public ChatResponse chat(@RequestBody ChatRequest input, @AuthenticationPrincipal CurrentUser user,
                             HttpServletRequest request) {
        return assistant.chat(input, user, request.getRemoteAddr(), request.getHeader("X-Real-IP"));
    }
}
