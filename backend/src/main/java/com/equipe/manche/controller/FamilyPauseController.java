package com.equipe.manche.controller;

import com.equipe.manche.dto.FamilyPauseRequest;
import com.equipe.manche.dto.FamilyPauseResponse;
import com.equipe.manche.service.TraverseeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/family")
public class FamilyPauseController {

    private final TraverseeService traversee;

    public FamilyPauseController(TraverseeService traversee) {
        this.traversee = traversee;
    }

    @PostMapping("/pauses")
    @ResponseStatus(HttpStatus.CREATED)
    public FamilyPauseResponse pause(@Valid @RequestBody FamilyPauseRequest request) {
        return traversee.savePause(request);
    }
}
