package com.equipe.manche.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;

/**
 * Contenus fixes servis tels quels : infos de traversée et banque de questions du quiz.
 * Lus une seule fois au démarrage (une erreur dans un fichier empêche le démarrage).
 */
@Service
public class StaticContentService {

    private final JsonNode journeyInfo;
    private final JsonNode quizQuestions;

    public StaticContentService(ObjectMapper mapper) {
        this.journeyInfo = read(mapper, "journey/info.json");
        this.quizQuestions = read(mapper, "quiz/questions.json");
    }

    public JsonNode journeyInfo() {
        return journeyInfo;
    }

    public JsonNode quizQuestions() {
        return quizQuestions;
    }

    private static JsonNode read(ObjectMapper mapper, String path) {
        try (InputStream in = new ClassPathResource(path).getInputStream()) {
            return mapper.readTree(in);
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible de lire " + path, e);
        }
    }
}
