package com.equipe.manche.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;

/** Pause en famille terminée pendant la traversée. */
@Entity
@Table(name = "family_pause")
public class FamilyPause {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "ended_at")
    private Instant endedAt;

    @Column(name = "duration_s")
    private Integer durationS;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "checklist", nullable = false)
    private List<String> checklist;

    private Double progress;

    @Column(name = "received_at", nullable = false)
    private Instant receivedAt;

    protected FamilyPause() {
    }

    public FamilyPause(Instant startedAt, Instant endedAt, Integer durationS,
                       List<String> checklist, Double progress) {
        this.startedAt = startedAt;
        this.endedAt = endedAt;
        this.durationS = durationS;
        this.checklist = checklist == null ? List.of() : checklist;
        this.progress = progress;
        this.receivedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Instant getStartedAt() { return startedAt; }
    public Instant getEndedAt() { return endedAt; }
    public Integer getDurationS() { return durationS; }
    public List<String> getChecklist() { return checklist; }
    public Double getProgress() { return progress; }
    public Instant getReceivedAt() { return receivedAt; }
}
