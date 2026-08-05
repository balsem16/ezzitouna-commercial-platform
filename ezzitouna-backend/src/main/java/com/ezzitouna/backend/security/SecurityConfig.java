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

                        .requestMatchers(
                                "/reviews/**"
                        ).permitAll()



                        // CREATE ORDER PUBLIC
                        .requestMatchers(
                                HttpMethod.POST,
                                "/orders"
                        ).permitAll()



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



                        // EVERYTHING ELSE
                        .anyRequest().authenticated()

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

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {


        CorsConfiguration configuration =
                new CorsConfiguration();



        configuration.setAllowedOrigins(
                List.of(
                        "http://localhost:5173",
                        "http://localhost:5174"
                )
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