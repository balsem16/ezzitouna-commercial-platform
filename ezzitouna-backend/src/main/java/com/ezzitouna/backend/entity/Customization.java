package com.ezzitouna.backend.entity;

import jakarta.persistence.*;
import lombok.*;
@Entity
@Table(name = "customization")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Customization {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String logo;

    private String banner;

    @Column(name = "primary_color")
    private String primaryColor;

    private String footer;

    private String facebook;

    private String instagram;

    private String linkedin;

    private String youtube;

    private String whatsapp;

    private String address;

    private String phone;

    private String email;

    @Column(length = 3000)
    private String googleMap;
}