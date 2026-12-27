package com.ezzitouna.backend.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.http.HttpMethod;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;


@Configuration
public class SecurityConfig {


    private final JwtFilter jwtFilter;


    public SecurityConfig(JwtFilter jwtFilter) {

        this.jwtFilter = jwtFilter;

    }



    // =====================================================
    // SECURITY FILTER CHAIN
    // =====================================================

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {


        http

                .csrf(csrf -> csrf.disable())


                .cors(Customizer.withDefaults())


                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )


                .authorizeHttpRequests(auth -> auth


                        // CORS
                        .requestMatchers(
                                HttpMethod.OPTIONS,
                                "/**"
                        ).permitAll()



                        // AUTH
                        .requestMatchers(
                                "/auth/**"
                        ).permitAll()

                        // Documentation de l'API (Swagger)
                        .requestMatchers(
                                "/swagger-ui.html",
                                "/swagger-ui/**",
                                "/v3/api-docs/**"
                        ).permitAll()

                        // Page du livreur (lien secret)
                        .requestMatchers(
                                "/delivery/**"
                        ).permitAll()

                        // Alerte « Prévenez-moi » : dépôt public
                        .requestMatchers(
                                HttpMethod.POST,
                                "/stock-alerts"
                        ).permitAll()

                        // Retours clients : demande et suivi (référence + téléphone)
                        .requestMatchers(HttpMethod.POST, "/returns").permitAll()
                        .requestMatchers(HttpMethod.GET, "/returns/track").permitAll()

                        // Codes promo, livreurs : admin
                        .requestMatchers(
                                "/coupons/**",
                                "/couriers/**",
                                "/admin/**"
                        ).hasAnyRole("ADMIN", "SUPER_ADMIN")



                        // PRODUCTS GET PUBLIC
                        .requestMatchers(
                                HttpMethod.GET,
                                "/products/**"
                        ).permitAll()



                        // PRODUCT IMAGES PUBLIC
                        .requestMatchers(
                                HttpMethod.GET,
                                "/products/images/**"
                        ).permitAll()



                        // PRODUCT UPLOAD
                        .requestMatchers(
                                "/products/upload-image"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // CREATE PRODUCT
                        .requestMatchers(
                                HttpMethod.POST,
                                "/products"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // UPDATE PRODUCT
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/products/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // DELETE PRODUCT
                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/products/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // CATEGORIES
                        .requestMatchers(
                                "/categories/**"
                        ).permitAll()



                        // =========================
                        // PUBLIC REVIEWS
                        // =========================

                        // Avis : lecture et dépôt publics, suppression admin
                        .requestMatchers(
                                HttpMethod.GET,
                                "/reviews/**"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/reviews"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/reviews/**"
                        ).hasAnyRole("ADMIN", "SUPER_ADMIN")

                        // Formulaire de contact public
                        .requestMatchers(
                                HttpMethod.POST,
                                "/contact"
                        ).permitAll()

                        .requestMatchers(
                                "/contact/**",
                                "/notifications/**"
                        ).hasAnyRole("ADMIN", "SUPER_ADMIN")



                        // =========================
                        // IA : endpoints publics
                        // =========================

                        .requestMatchers(
                                HttpMethod.GET,
                                "/ai/recommendations/**",
                                "/ai/trending",
                                "/ai/reviews/product/**"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/ai/recommendations/cart",
                                "/ai/chat"
                        ).permitAll()

                        // Recherche intelligente (public)
                        .requestMatchers(
                                HttpMethod.GET,
                                "/ai/search"
                        ).permitAll()

                        // IA : analyses réservées aux admins
                        .requestMatchers(
                                "/ai/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // CREATE ORDER PUBLIC
                        .requestMatchers(
                                HttpMethod.POST,
                                "/orders",
                                "/orders/quote",
                                "/orders/track/cancel"
                        ).permitAll()



                        // ORDER TRACKING PUBLIC (référence + téléphone)
                        .requestMatchers(
                                HttpMethod.GET,
                                "/orders/track"
                        ).permitAll()



                        // DELETE ORDER : SUPER ADMIN ONLY
                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/orders/**"
                        ).hasRole("SUPER_ADMIN")



                        // ORDER ITEMS (lecture admin)
                        .requestMatchers(
                                "/order-items/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // STOCK
                        .requestMatchers(
                                "/stock/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // TAKE ORDER
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/orders/*/take"
                        ).hasRole("ADMIN")



                        // ADMIN ORDER STATISTICS
                        .requestMatchers(
                                "/orders/admin/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // ADMIN ORDERS
                        .requestMatchers(
                                "/orders/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // PUBLIC CUSTOMIZATION
                        .requestMatchers(
                                "/customization/public"
                        ).permitAll()



                        // CUSTOMIZATION IMAGES
                        .requestMatchers(
                                HttpMethod.GET,
                                "/customization/images/**"
                        ).permitAll()



                        // SUPER ADMIN
                        .requestMatchers(
                                "/users/create-admin"
                        ).hasRole("SUPER_ADMIN")



                        .requestMatchers(
                                "/users/create-super-admin"
                        ).hasRole("SUPER_ADMIN")



                        // USERS
                        .requestMatchers(
                                "/users/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // CUSTOMIZATION ADMIN
                        .requestMatchers(
                                "/customization/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // DASHBOARD
                        .requestMatchers(
                                "/dashboard/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )



                        // Comptes clients
                        .requestMatchers(
                                "/customer/auth/**"
                        ).permitAll()

                        .requestMatchers(
                                "/customer/**"
                        ).hasRole("CLIENT")

                        // TOUT LE RESTE : administrateurs seulement
                        // (un client connecté n'a jamais accès à l'administration)
                        .anyRequest().hasAnyRole("ADMIN", "SUPER_ADMIN")

                )



                .addFilterBefore(
                        jwtFilter,
                        UsernamePasswordAuthenticationFilter.class
                );



        return http.build();

    }





    // =====================================================
    // CORS CONFIGURATION
    // =====================================================

    @org.springframework.beans.factory.annotation.Value("${app.cors.allowed-origins:http://localhost:5173,http://localhost:5174}")
    private String allowedOrigins;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {


        CorsConfiguration configuration =
                new CorsConfiguration();



        // Adresses autorisées à appeler l'API (séparées par des virgules).
        // En ligne : CORS_ORIGINS=https://ezzitouna.onrender.com
        configuration.setAllowedOrigins(
                java.util.Arrays.stream(allowedOrigins.split(","))
                        .map(String::trim)
                        .filter(o -> !o.isEmpty())
                        .toList()
        );



        configuration.setAllowedMethods(
                List.of(
                        "GET",
                        "POST",
                        "PUT",
                        "DELETE",
                        "PATCH",
                        "OPTIONS"
                )
        );



        configuration.setAllowedHeaders(
                List.of("*")
        );



        configuration.setAllowCredentials(true);



        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();



        source.registerCorsConfiguration(
                "/**",
                configuration
        );



        return source;

    }





    // =====================================================
    // AUTHENTICATION MANAGER
    // =====================================================

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration
    ) {


        return configuration.getAuthenticationManager();

    }


}