package com.equipe.manche.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public record FamilyPauseRequest(
        Instant startedAt,
        Instant endedAt,
        @PositiveOrZero Integer durationS,
        @Size(max = 10) List<@Size(max = 20) String> checklist,
        @DecimalMin("0") @DecimalMax("1") Double progress) {
}
