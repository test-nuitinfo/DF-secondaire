package com.equipe.manche.dto;

import com.equipe.manche.model.FamilyPause;

import java.time.Instant;
import java.util.List;

public record FamilyPauseResponse(
        Long id, Instant startedAt, Instant endedAt, Integer durationS,
        List<String> checklist, Double progress, Instant receivedAt) {

    public static FamilyPauseResponse from(FamilyPause p) {
        return new FamilyPauseResponse(p.getId(), p.getStartedAt(), p.getEndedAt(), p.getDurationS(),
                p.getChecklist(), p.getProgress(), p.getReceivedAt());
    }
}
