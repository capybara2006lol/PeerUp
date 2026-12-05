package com.peerup.backend.question;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AnswerRequest(@NotBlank @Size(min = 25, max = 8000) String answer) {
}
