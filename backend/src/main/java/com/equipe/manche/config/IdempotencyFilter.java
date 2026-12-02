package com.equipe.manche.config;

import com.equipe.manche.model.ProcessedRequest;
import com.equipe.manche.repository.ProcessedRequestRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.Set;

/**
 * Anti-doublon pour la file d'attente hors ligne du front.
 *
 * Pour un POST/PUT/PATCH/DELETE sous /api/ portant l'en-tête Idempotency-Key :
 * - première fois : la requête est traitée normalement, puis sa réponse est enregistrée ;
 * - fois suivantes : la réponse enregistrée est renvoyée telle quelle, avec
 *   Idempotency-Replayed: true, sans retraiter la requête.
 *
 * Les réponses 5xx ne sont pas enregistrées : le front peut réessayer avec la même clé.
 * Une clé réutilisée pour une autre méthode ou une autre URL est refusée (422).
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class IdempotencyFilter extends OncePerRequestFilter {

    public static final String KEY_HEADER = "Idempotency-Key";
    public static final String REPLAYED_HEADER = "Idempotency-Replayed";
    private static final Set<String> WRITE_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");
    private static final int MAX_KEY_LENGTH = 100;

    private static final Logger log = LoggerFactory.getLogger(IdempotencyFilter.class);

    private final ProcessedRequestRepository repository;

    public IdempotencyFilter(ProcessedRequestRepository repository) {
        this.repository = repository;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String key = request.getHeader(KEY_HEADER);
        return key == null || key.isBlank()
                || !WRITE_METHODS.contains(request.getMethod())
                || !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String key = request.getHeader(KEY_HEADER).trim();
        String method = request.getMethod();
        String path = request.getRequestURI();

        if (key.length() > MAX_KEY_LENGTH) {
            writeError(response, 400, "Idempotency-Key trop longue (100 caractères maximum)");
            return;
        }

        Optional<ProcessedRequest> existing = repository.findById(key);
        if (existing.isPresent()) {
            ProcessedRequest saved = existing.get();
            if (!saved.getMethod().equals(method) || !saved.getPath().equals(path)) {
                writeError(response, 422, "Idempotency-Key déjà utilisée pour une autre requête");
                return;
            }
            replay(response, saved);
            return;
        }

        ContentCachingResponseWrapper wrapper = new ContentCachingResponseWrapper(response);
        try {
            chain.doFilter(request, wrapper);
            int status = wrapper.getStatus();
            if (status < 500) {
                String body = new String(wrapper.getContentAsByteArray(), StandardCharsets.UTF_8);
                save(new ProcessedRequest(key, method, path, status, wrapper.getContentType(), body));
            }
        } finally {
            wrapper.copyBodyToResponse();
        }
    }

    private void save(ProcessedRequest processed) {
        try {
            repository.save(processed);
        } catch (DataIntegrityViolationException e) {
            // Deux envois simultanés avec la même clé : le premier enregistré fait foi.
            log.warn("Idempotency-Key {} déjà enregistrée par une requête concurrente", processed.getIdempotencyKey());
        }
    }

    private void replay(HttpServletResponse response, ProcessedRequest saved) throws IOException {
        response.setStatus(saved.getStatusCode());
        response.setHeader(REPLAYED_HEADER, "true");
        if (saved.getContentType() != null) {
            response.setContentType(saved.getContentType());
        }
        if (saved.getResponseBody() != null && !saved.getResponseBody().isEmpty()) {
            byte[] bytes = saved.getResponseBody().getBytes(StandardCharsets.UTF_8);
            response.setContentLength(bytes.length);
            response.getOutputStream().write(bytes);
        }
    }

    private void writeError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"error\":\"" + message + "\"}");
    }
}
