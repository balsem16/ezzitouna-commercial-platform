package com.ezzitouna.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Active les tâches planifiées (alertes retour en stock). */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
