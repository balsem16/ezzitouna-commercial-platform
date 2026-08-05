package com.ezzitouna.backend.service;

import com.ezzitouna.backend.entity.User;
import com.ezzitouna.backend.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService {

    private final UserRepository repository;

    private final PasswordEncoder encoder;

    private final AuditLogService auditLogService;


    public UserService(
            UserRepository repository,
            PasswordEncoder encoder,
            AuditLogService auditLogService
    ) {

        this.repository = repository;

        this.encoder = encoder;

        this.auditLogService = auditLogService;

    }


    // =========================
    // GET ALL USERS
    // =========================

    public List<User> getAllUsers() {

        return repository.findAll();

    }


    // =========================
    // GET USER BY ID
    // =========================

    public User getUserById(Long id) {

        return repository.findById(id)

                .orElseThrow(() ->
                        new RuntimeException(
                                "User not found : " + id
                        )
                );

    }


    // =========================
    // REGISTER
    // DISABLED FOR PUBLIC
    // =========================

    public User register(User user) {

        if (repository.findByEmail(user.getEmail()).isPresent()) {

            throw new RuntimeException(
                    "Email existe déjà"
            );

        }


        user.setPassword(
                encoder.encode(
                        user.getPassword()
                )
        );


        user.setRole("ADMIN");


        return repository.save(user);

    }


    // =========================
    // SAVE USER
    // =========================

    public User save(User user) {

        if (repository.findByEmail(user.getEmail()).isPresent()) {

            throw new RuntimeException(
                    "Email existe déjà"
            );

        }


        user.setPassword(
                encoder.encode(
                        user.getPassword()
                )
        );


        return repository.save(user);

    }


    // =========================
    // UPDATE USER
    // =========================

    public User update(
            Long id,
            User user
    ) {

        User old = getUserById(id);


        old.setUsername(
                user.getUsername()
        );


        old.setEmail(
                user.getEmail()
        );


        if (user.getPassword() != null
                &&
                !user.getPassword().isBlank()) {

            old.setPassword(

                    encoder.encode(
                            user.getPassword()
                    )

            );

        }


        if (user.getRole() != null
                &&
                !user.getRole().isBlank()) {

            old.setRole(
                    user.getRole()
            );

        }


        User saved = repository.save(old);


        auditLogService.save(

                "UPDATE_USER",

                saved.getUsername(),

                saved.getEmail()

        );


        return saved;

    }


    // =========================
    // DELETE USER
    // =========================

    public void delete(Long id) {

        User user = getUserById(id);


        repository.deleteById(id);


        auditLogService.save(

                "DELETE_USER",

                user.getUsername(),

                user.getEmail()

        );

    }


    // =========================
    // GET ADMINS
    // =========================

    public List<User> getAdmins() {

        return repository.findByRole(
                "ADMIN"
        );

    }


    // =========================
    // GET SUPER ADMINS
    // =========================

    public List<User> getSuperAdmins() {

        return repository.findByRole(
                "SUPER_ADMIN"
        );

    }


    // =========================
    // CREATE ADMIN
    // ONLY SUPER ADMIN
    // =========================

    public User createAdmin(User user) {

        if (repository.findByEmail(user.getEmail()).isPresent()) {

            throw new RuntimeException(
                    "Email existe déjà"
            );

        }


        user.setRole(
                "ADMIN"
        );


        user.setPassword(

                encoder.encode(
                        user.getPassword()
                )

        );


        user.setActive(true);


        User saved = repository.save(user);


        auditLogService.save(

                "CREATE_ADMIN",

                saved.getUsername(),

                saved.getEmail()

        );


        return saved;

    }


    // =========================
    // CREATE SUPER ADMIN
    // ONLY SUPER ADMIN
    // =========================

    public User createSuperAdmin(User user) {

        if (repository.findByEmail(user.getEmail()).isPresent()) {

            throw new RuntimeException(
                    "Email existe déjà"
            );

        }


        user.setRole(
                "SUPER_ADMIN"
        );


        user.setPassword(

                encoder.encode(
                        user.getPassword()
                )

        );


        user.setActive(true);


        User saved = repository.save(user);


        auditLogService.save(

                "CREATE_SUPER_ADMIN",

                saved.getUsername(),

                saved.getEmail()

        );


        return saved;

    }


    // =========================
    // ACTIVATE / DEACTIVATE ADMIN
    // ONLY SUPER ADMIN
    // =========================

    public User toggleAdminStatus(Long id) {

        User user = getUserById(id);


        /*
         * Only ADMIN accounts can be
         * activated / deactivated.
         */

        if (!"ADMIN".equals(user.getRole())) {

            throw new RuntimeException(
                    "Cette action concerne uniquement les ADMIN."
            );

        }


        // Boolean => getActive(), not isActive()
        user.setActive(
                !user.getActive()
        );


        User saved = repository.save(user);


        if (saved.getActive()) {

            auditLogService.save(

                    "ACTIVATE_ADMIN",

                    saved.getUsername(),

                    saved.getEmail()

            );

        }
        else {

            auditLogService.save(

                    "DEACTIVATE_ADMIN",

                    saved.getUsername(),

                    saved.getEmail()

            );

        }


        return saved;

    }


    // =========================
    // CHANGE ADMIN PASSWORD
    // ONLY SUPER ADMIN
    // =========================

    public User changePassword(
            Long id,
            String newPassword
    ) {

        User user = getUserById(id);


        /*
         * Password change from the
         * Super Admin page is only
         * for ADMIN accounts.
         */

        if (!"ADMIN".equals(user.getRole())) {

            throw new RuntimeException(
                    "Cette action concerne uniquement les ADMIN."
            );

        }


        if (newPassword == null
                ||
                newPassword.isBlank()) {

            throw new RuntimeException(
                    "Le nouveau mot de passe est obligatoire."
            );

        }


        user.setPassword(

                encoder.encode(
                        newPassword
                )

        );


        User saved = repository.save(user);


        auditLogService.save(

                "CHANGE_ADMIN_PASSWORD",

                saved.getUsername(),

                saved.getEmail()

        );


        return saved;

    }

}

