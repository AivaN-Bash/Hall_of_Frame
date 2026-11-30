package com.halloffame.config;

import com.halloffame.service.LocalStorageService;
import com.halloffame.service.StorageService;
import com.halloffame.service.SupabaseStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Selects the active {@link StorageService} backend based on environment configuration.
 * Uses Supabase Storage when both URL and service role key are provided; falls back to local disk otherwise.
 */
@Configuration
public class StorageConfig {

    private static final Logger log = LoggerFactory.getLogger(StorageConfig.class);

    @Bean
    public StorageService storageService(AppProperties properties) {
        AppProperties.Storage cfg = properties.storage();
        LocalStorageService local = new LocalStorageService(cfg.localDir(), cfg.maxUploadBytes());

        boolean hasSupabase = cfg.supabaseUrl() != null && !cfg.supabaseUrl().isBlank()
            && cfg.supabaseServiceRoleKey() != null && !cfg.supabaseServiceRoleKey().isBlank();

        if (hasSupabase) {
            String bucket = (cfg.supabaseBucket() == null || cfg.supabaseBucket().isBlank())
                ? "posters"
                : cfg.supabaseBucket().trim();
            log.info("Storage backend: Supabase Storage (bucket={})", bucket);
            return new SupabaseStorageService(
                cfg.supabaseUrl(),
                cfg.supabaseServiceRoleKey(),
                bucket,
                cfg.maxUploadBytes(),
                local
            );
        }

        log.info("Storage backend: Local filesystem (dir={})", cfg.localDir());
        return local;
    }
}
