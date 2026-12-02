package com.equipe.manche.controller;

import com.equipe.manche.dto.QuizScoreRequest;
import com.equipe.manche.dto.QuizScoreResponse;
import com.equipe.manche.service.StaticContentService;
import com.equipe.manche.service.TraverseeService;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/quiz")
public class QuizController {

    private final StaticContentService content;
    private final TraverseeService traversee;

    public QuizController(StaticContentService content, TraverseeService traversee) {
        this.content = content;
        this.traversee = traversee;
    }

    @GetMapping("/questions")
    public JsonNode questions() {
        return content.quizQuestions();
    }

    @PostMapping("/scores")
    @ResponseStatus(HttpStatus.CREATED)
    public QuizScoreResponse score(@Valid @RequestBody QuizScoreRequest request) {
        return traversee.saveScore(request);
    }
}
