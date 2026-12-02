package com.equipe.manche.dto;

import java.time.Instant;

/** Réponse de GET /api/health. */
public record HealthResponse(String status, Instant time) {
}
