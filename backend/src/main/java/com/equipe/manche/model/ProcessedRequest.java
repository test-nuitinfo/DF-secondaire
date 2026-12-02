package com.equipe.manche.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

/** Écriture déjà traitée, retrouvée grâce à son en-tête Idempotency-Key. */
@Entity
@Table(name = "processed_request")
public class ProcessedRequest {

    @Id
    @Column(name = "idempotency_key", length = 100)
    private String idempotencyKey;

    @Column(name = "method", nullable = false, length = 10)
    private String method;

    @Column(name = "path", nullable = false, length = 500)
    private String path;

    @Column(name = "status_code", nullable = false)
    private int statusCode;

    @Column(name = "content_type", length = 200)
    private String contentType;

    @Column(name = "response_body")
    private String responseBody;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected ProcessedRequest() {
    }

    public ProcessedRequest(String idempotencyKey, String method, String path, int statusCode,
                            String contentType, String responseBody) {
        this.idempotencyKey = idempotencyKey;
        this.method = method;
        this.path = path;
        this.statusCode = statusCode;
        this.contentType = contentType;
        this.responseBody = responseBody;
        this.createdAt = Instant.now();
    }

    public String getIdempotencyKey() { return idempotencyKey; }
    public String getMethod() { return method; }
    public String getPath() { return path; }
    public int getStatusCode() { return statusCode; }
    public String getContentType() { return contentType; }
    public String getResponseBody() { return responseBody; }
    public Instant getCreatedAt() { return createdAt; }
}
