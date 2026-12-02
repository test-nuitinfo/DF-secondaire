package com.equipe.manche.controller;

import com.equipe.manche.dto.*;
import com.equipe.manche.model.PlayerScore;
import com.equipe.manche.repository.ProcessedRequestRepository;
import com.equipe.manche.service.StaticContentService;
import com.equipe.manche.service.TraverseeService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {JourneyController.class, QuizController.class, FamilyPauseController.class})
@Import({ApiExceptionHandler.class, StaticContentService.class})
class TraverseeControllersTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @MockitoBean TraverseeService traversee;
    @MockitoBean ProcessedRequestRepository processedRequests;

    private static final Instant NOW = Instant.parse("2026-12-03T20:00:00Z");

    @Test
    void infosDeTraversee() throws Exception {
        mvc.perform(get("/api/journey/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.departure.code").value("FOL"))
                .andExpect(jsonPath("$.arrival.code").value("COQ"))
                .andExpect(jsonPath("$.durationMin").value(35));
    }

    @Test
    void questionsBilinguesAuFormatAttenduParLeFront() throws Exception {
        mvc.perform(get("/api/quiz/questions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[*].answer", everyItem(instanceOf(Integer.class))))
                .andExpect(jsonPath("$[*].fr.q", everyItem(not(emptyString()))))
                .andExpect(jsonPath("$[*].en.options", everyItem(hasSize(4))));
    }

    @Test
    void scoreEnregistre() throws Exception {
        when(traversee.saveScore(any())).thenReturn(new QuizScoreResponse(12L, "family", "fr", NOW, NOW, 6,
                List.of(new PlayerScore("Léa", 350, 3, 3)), NOW));

        mvc.perform(post("/api/quiz/scores").contentType(MediaType.APPLICATION_JSON).content("""
                        {"level":"family","lang":"fr","startedAt":"2026-12-03T20:00:00Z",
                         "finishedAt":"2026-12-03T20:04:30Z","questionCount":6,
                         "players":[{"name":"Léa","score":350,"correct":3,"answered":3}]}"""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(12))
                .andExpect(jsonPath("$.players[0].name").value("Léa"))
                .andExpect(jsonPath("$.receivedAt").value("2026-12-03T20:00:00Z"));
    }

    @Test
    void scoreSansJoueursRefuse() throws Exception {
        mvc.perform(post("/api/quiz/scores").contentType(MediaType.APPLICATION_JSON).content("{\"level\":\"kids\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation"))
                .andExpect(jsonPath("$.message", containsString("players")));
        verifyNoInteractions(traversee);
    }

    @Test
    void joueurSansNomRefuse() throws Exception {
        mvc.perform(post("/api/quiz/scores").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"players\":[{\"name\":\" \",\"score\":1}]}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(traversee);
    }

    @Test
    void evenementEnregistre() throws Exception {
        when(traversee.saveEvent(any())).thenReturn(new JourneyEventResponse(3L, "border", "border", 0.45, 24.1,
                NOW, "fr", NOW));

        mvc.perform(post("/api/journey/events").contentType(MediaType.APPLICATION_JSON).content("""
                        {"eventId":"border","type":"border","progress":0.45,"km":24.1,
                         "occurredAt":"2026-12-03T20:00:00Z","lang":"fr"}"""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(3))
                .andExpect(jsonPath("$.type").value("border"));
    }

    @Test
    void evenementSansTypeRefuse() throws Exception {
        mvc.perform(post("/api/journey/events").contentType(MediaType.APPLICATION_JSON).content("{\"progress\":0.5}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("type")));
    }

    @Test
    void progressionHorsBornesRefusee() throws Exception {
        mvc.perform(post("/api/journey/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"border\",\"progress\":1.5}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void pauseEnregistree() throws Exception {
        when(traversee.savePause(any())).thenReturn(new FamilyPauseResponse(1L, NOW, NOW, 240,
                List.of("water", "stretch"), 0.6, NOW));

        mvc.perform(post("/api/family/pauses").contentType(MediaType.APPLICATION_JSON).content("""
                        {"startedAt":"2026-12-03T20:15:00Z","endedAt":"2026-12-03T20:19:00Z",
                         "durationS":240,"checklist":["water","stretch"],"progress":0.6}"""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.checklist", contains("water", "stretch")));
    }

    @Test
    void jsonIllisibleRefuse() throws Exception {
        mvc.perform(post("/api/family/pauses").contentType(MediaType.APPLICATION_JSON).content("{pas du json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("bad_request"));
    }
}
