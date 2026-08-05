package com.ezzitouna.backend.repository;

import com.ezzitouna.backend.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository
        extends JpaRepository<User, Long> {


    // Login / search by username
    Optional<User> findByUsername(String username);


    // Login with email
    Optional<User> findByEmail(String email);


    // Get admins or super admins
    List<User> findByRole(String role);


    // =========================
    // GET ADMINS BY STATUS
    // =========================

    List<User> findByRoleAndActive(
            String role,
            Boolean active
    );

}