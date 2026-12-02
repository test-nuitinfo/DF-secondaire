package com.equipe.manche.controller;

import com.equipe.manche.dto.HealthResponse;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

/**
 * Point de contrôle utilisé par le front pour savoir si le réseau est vraiment disponible.
 * Jamais mis en cache, sinon le service worker pourrait répondre « UP » hors ligne.
 */
@RestController
@RequestMapping("/api")
public class HealthController {

    @GetMapping("/health")
    public ResponseEntity<HealthResponse> health() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new HealthResponse("UP", Instant.now()));
    }
}
