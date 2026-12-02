package com.equipe.manche.dto;

import com.equipe.manche.model.PlayerScore;
import com.equipe.manche.model.QuizScore;

import java.time.Instant;
import java.util.List;

public record QuizScoreResponse(
        Long id, String level, String lang, Instant startedAt, Instant finishedAt,
        Integer questionCount, List<PlayerScore> players, Instant receivedAt) {

    public static QuizScoreResponse from(QuizScore s) {
        return new QuizScoreResponse(s.getId(), s.getLevel(), s.getLang(), s.getStartedAt(),
                s.getFinishedAt(), s.getQuestionCount(), s.getPlayers(), s.getReceivedAt());
    }
}
