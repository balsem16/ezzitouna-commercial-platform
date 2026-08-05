package com.ezzitouna.backend.entity;


import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;



@Entity
@Table(name="audit_logs")

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor

public class AuditLog {



    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;



    private String action;



    private String username;



    private String email;



    private LocalDateTime date = LocalDateTime.now();


}
