-- Défi « Mission sous la Manche » : données envoyées par le front (souvent en différé)

CREATE TABLE quiz_score (
    id             BIGSERIAL PRIMARY KEY,
    level          VARCHAR(20),
    lang           VARCHAR(5),
    started_at     TIMESTAMP WITH TIME ZONE,
    finished_at    TIMESTAMP WITH TIME ZONE,
    question_count INTEGER,
    players        JSONB NOT NULL,
    received_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE journey_event (
    id          BIGSERIAL PRIMARY KEY,
    event_id    VARCHAR(50),
    type        VARCHAR(30) NOT NULL,
    progress    DOUBLE PRECISION,
    km          DOUBLE PRECISION,
    occurred_at TIMESTAMP WITH TIME ZONE,
    lang        VARCHAR(5),
    received_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE family_pause (
    id          BIGSERIAL PRIMARY KEY,
    started_at  TIMESTAMP WITH TIME ZONE,
    ended_at    TIMESTAMP WITH TIME ZONE,
    duration_s  INTEGER,
    checklist   JSONB NOT NULL DEFAULT '[]'::jsonb,
    progress    DOUBLE PRECISION,
    received_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
