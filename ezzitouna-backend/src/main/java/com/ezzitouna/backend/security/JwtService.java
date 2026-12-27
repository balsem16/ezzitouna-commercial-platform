package com.ezzitouna.backend.security;


import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Date;



@Service
public class JwtService {



    // Clé lue depuis application.properties / variable d'environnement JWT_SECRET
    @Value("${app.jwt.secret}")
    private String SECRET_KEY;

    // Durée de validité du token (ms) - 24h par défaut
    @Value("${app.jwt.expiration-ms:86400000}")
    private long expirationMs;





    // Générer Token JWT

    public String generateToken(
            String email,
            String role
    ){

        return Jwts.builder()


                .setSubject(email)


                .claim(
                        "role",
                        role
                )


                .setIssuedAt(
                        new Date()
                )


                .setExpiration(

                        new Date(
                                System.currentTimeMillis()
                                        +
                                        expirationMs
                        )

                )


                .signWith(
                        SignatureAlgorithm.HS256,
                        SECRET_KEY
                )


                .compact();

    }







    // Lire toutes les informations du token

    public Claims extractClaims(
            String token
    ){


        return Jwts.parser()


                .setSigningKey(
                        SECRET_KEY
                )


                .parseClaimsJws(
                        token
                )


                .getBody();


    }







    // Extraire Email

    public String extractEmail(
            String token
    ){

        return extractClaims(token)
                .getSubject();

    }








    // Extraire Role

    public String extractRole(
            String token
    ){

        return extractClaims(token)
                .get(
                        "role",
                        String.class
                );

    }


}