package com.ezzitouna.backend.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class PromotionRequest {

    private Double percentage;

    private LocalDateTime startDate;

    private LocalDateTime endDate;
}