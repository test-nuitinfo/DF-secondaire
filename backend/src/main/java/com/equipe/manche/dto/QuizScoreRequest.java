package com.equipe.manche.dto;

import com.equipe.manche.model.PlayerScore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public record QuizScoreRequest(
        @Size(max = 20) String level,
        @Size(max = 5) String lang,
        Instant startedAt,
        Instant finishedAt,
        Integer questionCount,
        @NotEmpty @Size(max = 8) List<@Valid PlayerScore> players) {
}
