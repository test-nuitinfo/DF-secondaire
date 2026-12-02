package com.equipe.manche.controller;

import com.equipe.manche.dto.JourneyEventRequest;
import com.equipe.manche.dto.JourneyEventResponse;
import com.equipe.manche.service.StaticContentService;
import com.equipe.manche.service.TraverseeService;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/journey")
public class JourneyController {

    private final StaticContentService content;
    private final TraverseeService traversee;

    public JourneyController(StaticContentService content, TraverseeService traversee) {
        this.content = content;
        this.traversee = traversee;
    }

    @GetMapping("/info")
    public JsonNode info() {
        return content.journeyInfo();
    }

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.CREATED)
    public JourneyEventResponse event(@Valid @RequestBody JourneyEventRequest request) {
        return traversee.saveEvent(request);
    }
}
