package com.equipe.manche.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record JourneyEventRequest(
        @Size(max = 50) String eventId,
        @NotBlank @Size(max = 30) String type,
        @DecimalMin("0") @DecimalMax("1") Double progress,
        Double km,
        Instant occurredAt,
        @Size(max = 5) String lang) {
}
