package com.ezzitouna.backend.controller;


import com.ezzitouna.backend.dto.AuthResponse;
import com.ezzitouna.backend.dto.LoginRequest;

import com.ezzitouna.backend.service.AuthService;

import org.springframework.web.bind.annotation.*;



@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {



    private final AuthService authService;




    public AuthController(AuthService authService) {

        this.authService = authService;

    }





    // =========================
    // LOGIN
    // ADMIN + SUPER ADMIN
    // =========================

    @PostMapping("/login")
    public AuthResponse login(
            @RequestBody LoginRequest request
    ) {



        String token = authService.login(

                request.getEmail(),

                request.getPassword()

        );



        return new AuthResponse(

                "Connecté avec succès",

                token

        );


    }



}