package com.equipe.manche.repository;

import com.equipe.manche.model.JourneyEvent;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JourneyEventRepository extends JpaRepository<JourneyEvent, Long> {
}
