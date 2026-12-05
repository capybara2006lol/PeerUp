package com.peerup.backend.book;

import jakarta.validation.constraints.NotNull;

public record PublishBookRequest(@NotNull Boolean published) {}
