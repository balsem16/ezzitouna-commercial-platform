package com.ezzitouna.backend.courier;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Livreur. Il n'a pas de compte : il reçoit un lien secret
 * (/livreur/{token}) pour voir ses livraisons et les marquer livrées.
 */
@Entity
@Table(name = "couriers")
@Getter
@Setter
@NoArgsConstructor
public class Courier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 120, nullable = false)
    private String name;

    @Column(length = 30)
    private String phone;

    /** Zone habituelle (ex : Bizerte, Grand Tunis) */
    @Column(length = 120)
    private String zone;

    private Boolean active = true;

    /** Lien secret du livreur (visible seulement par les admins) */
    @Column(length = 64, unique = true)
    private String token;

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
