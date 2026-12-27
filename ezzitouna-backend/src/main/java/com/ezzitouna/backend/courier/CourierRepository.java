package com.ezzitouna.backend.courier;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourierRepository extends JpaRepository<Courier, Long> {

    Optional<Courier> findByToken(String token);

    List<Courier> findAllByOrderByNameAsc();
}
