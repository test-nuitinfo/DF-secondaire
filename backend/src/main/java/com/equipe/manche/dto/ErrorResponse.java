package com.equipe.manche.dto;

/** Corps de toute réponse d'erreur : {"error": "<code>", "message": "<explication>"}. */
public record ErrorResponse(String error, String message) {
}
