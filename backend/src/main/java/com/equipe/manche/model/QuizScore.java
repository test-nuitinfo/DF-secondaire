package com.equipe.manche.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;

/** Résultat d'une partie de quiz en famille. */
@Entity
@Table(name = "quiz_score")
public class QuizScore {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String level;
    private String lang;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    @Column(name = "question_count")
    private Integer questionCount;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "players", nullable = false)
    private List<PlayerScore> players;

    @Column(name = "received_at", nullable = false)
    private Instant receivedAt;

    protected QuizScore() {
    }

    public QuizScore(String level, String lang, Instant startedAt, Instant finishedAt,
                     Integer questionCount, List<PlayerScore> players) {
        this.level = level;
        this.lang = lang;
        this.startedAt = startedAt;
        this.finishedAt = finishedAt;
        this.questionCount = questionCount;
        this.players = players;
        this.receivedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getLevel() { return level; }
    public String getLang() { return lang; }
    public Instant getStartedAt() { return startedAt; }
    public Instant getFinishedAt() { return finishedAt; }
    public Integer getQuestionCount() { return questionCount; }
    public List<PlayerScore> getPlayers() { return players; }
    public Instant getReceivedAt() { return receivedAt; }
}
