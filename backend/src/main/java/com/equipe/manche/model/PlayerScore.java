package com.equipe.manche.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Score d'un joueur dans une partie de quiz (stocké en JSON dans quiz_score.players). */
public record PlayerScore(
        @NotBlank @Size(max = 40) String name,
        int score,
        int correct,
        int answered) {
}
