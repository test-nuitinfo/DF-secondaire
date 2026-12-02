package com.equipe.manche.service;

import com.equipe.manche.dto.*;
import com.equipe.manche.model.FamilyPause;
import com.equipe.manche.model.JourneyEvent;
import com.equipe.manche.model.QuizScore;
import com.equipe.manche.repository.FamilyPauseRepository;
import com.equipe.manche.repository.JourneyEventRepository;
import com.equipe.manche.repository.QuizScoreRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Enregistre ce que le front envoie pendant (ou après) la traversée. */
@Service
public class TraverseeService {

    private final QuizScoreRepository scores;
    private final JourneyEventRepository events;
    private final FamilyPauseRepository pauses;

    public TraverseeService(QuizScoreRepository scores, JourneyEventRepository events,
                            FamilyPauseRepository pauses) {
        this.scores = scores;
        this.events = events;
        this.pauses = pauses;
    }

    @Transactional
    public QuizScoreResponse saveScore(QuizScoreRequest r) {
        QuizScore saved = scores.save(new QuizScore(r.level(), r.lang(), r.startedAt(), r.finishedAt(),
                r.questionCount(), r.players()));
        return QuizScoreResponse.from(saved);
    }

    @Transactional
    public JourneyEventResponse saveEvent(JourneyEventRequest r) {
        JourneyEvent saved = events.save(new JourneyEvent(r.eventId(), r.type(), r.progress(), r.km(),
                r.occurredAt(), r.lang()));
        return JourneyEventResponse.from(saved);
    }

    @Transactional
    public FamilyPauseResponse savePause(FamilyPauseRequest r) {
        FamilyPause saved = pauses.save(new FamilyPause(r.startedAt(), r.endedAt(), r.durationS(),
                r.checklist(), r.progress()));
        return FamilyPauseResponse.from(saved);
    }
}
