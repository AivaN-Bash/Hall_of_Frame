package com.halloffame.controller;

import com.halloffame.service.StorageService;
import com.halloffame.service.SupabaseStorageService;
import java.time.Instant;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Lightweight liveness endpoint for load balancers and hosting health checks.
 */
@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final StorageService storageService;

    public HealthController(StorageService storageService) {
        this.storageService = storageService;
    }

    public record HealthResponse(String status, String storage, Instant timestamp) {}

    @GetMapping
    public HealthResponse health() {
        String storageProvider = (storageService instanceof SupabaseStorageService) ? "supabase" : "local";
        return new HealthResponse("ok", storageProvider, Instant.now());
    }
}
