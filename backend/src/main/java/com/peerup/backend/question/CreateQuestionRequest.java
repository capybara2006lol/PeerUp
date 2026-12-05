package com.peerup.backend.question;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateQuestionRequest(
    String lesson,
    String section,
    @NotBlank @Size(min = 12, max = 4000) String text
) {
}
