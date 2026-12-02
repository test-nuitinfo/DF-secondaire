package com.equipe.manche.model;

import jakarta.persistence.*;

import java.time.Instant;

/** Événement survenu pendant la traversée (entrée tunnel, frontière, turbulence…). */
@Entity
@Table(name = "journey_event")
public class JourneyEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_id")
    private String eventId;

    @Column(nullable = false)
    private String type;

    private Double progress;
    private Double km;

    @Column(name = "occurred_at")
    private Instant occurredAt;

    private String lang;

    @Column(name = "received_at", nullable = false)
    private Instant receivedAt;

    protected JourneyEvent() {
    }

    public JourneyEvent(String eventId, String type, Double progress, Double km,
                        Instant occurredAt, String lang) {
        this.eventId = eventId;
        this.type = type;
        this.progress = progress;
        this.km = km;
        this.occurredAt = occurredAt;
        this.lang = lang;
        this.receivedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getEventId() { return eventId; }
    public String getType() { return type; }
    public Double getProgress() { return progress; }
    public Double getKm() { return km; }
    public Instant getOccurredAt() { return occurredAt; }
    public String getLang() { return lang; }
    public Instant getReceivedAt() { return receivedAt; }
}
