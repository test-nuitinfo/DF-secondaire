-- Écritures déjà traitées (anti-doublon au renvoi de la file hors ligne)
CREATE TABLE processed_request (
    idempotency_key VARCHAR(100) PRIMARY KEY,
    method          VARCHAR(10)  NOT NULL,
    path            VARCHAR(500) NOT NULL,
    status_code     INTEGER      NOT NULL,
    content_type    VARCHAR(200),
    response_body   TEXT,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
