package com.equipe.manche.dto;

import com.equipe.manche.model.JourneyEvent;

import java.time.Instant;

public record JourneyEventResponse(
        Long id, String eventId, String type, Double progress, Double km,
        Instant occurredAt, String lang, Instant receivedAt) {

    public static JourneyEventResponse from(JourneyEvent e) {
        return new JourneyEventResponse(e.getId(), e.getEventId(), e.getType(), e.getProgress(),
                e.getKm(), e.getOccurredAt(), e.getLang(), e.getReceivedAt());
    }
}
