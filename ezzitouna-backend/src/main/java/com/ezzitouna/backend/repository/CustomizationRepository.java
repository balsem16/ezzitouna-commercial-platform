package com.ezzitouna.backend.repository;

import com.ezzitouna.backend.entity.Customization;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CustomizationRepository extends JpaRepository<Customization, Long> {

    /** La configuration du site : toujours la même ligne (la plus ancienne). */
    Optional<Customization> findFirstByOrderByIdAsc();

}