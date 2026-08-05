package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.dto.UserResponse;
import com.ezzitouna.backend.entity.User;
import com.ezzitouna.backend.service.UserService;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/users")
@CrossOrigin(origins = "http://localhost:5173")
public class UserController {

    private final UserService service;


    public UserController(UserService service) {

        this.service = service;

    }



// =========================
// GET ALL USERS
// ADMIN + SUPER ADMIN
// =========================

    @GetMapping
    public List<UserResponse> getAllUsers() {

        return service.getAllUsers()
                .stream()
                .map(this::convert)
                .toList();

    }





// =========================
// GET ADMINS
// =========================

    @GetMapping("/admins")
    public List<UserResponse> getAdmins() {

        return service.getAdmins()
                .stream()
                .map(this::convert)
                .toList();

    }





// =========================
// GET SUPER ADMINS
// =========================

    @GetMapping("/super-admins")
    public List<UserResponse> getSuperAdmins() {

        return service.getSuperAdmins()
                .stream()
                .map(this::convert)
                .toList();

    }





// =========================
// CREATE ADMIN
// SUPER ADMIN ONLY
// =========================

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PostMapping("/create-admin")
    public UserResponse createAdmin(
            @RequestBody User user
    ) {

        return convert(
                service.createAdmin(user)
        );

    }





// =========================
// CREATE SUPER ADMIN
// SUPER ADMIN ONLY
// =========================

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PostMapping("/create-super-admin")
    public UserResponse createSuperAdmin(
            @RequestBody User user
    ) {

        return convert(
                service.createSuperAdmin(user)
        );

    }





// =========================
// GET USER BY ID
// =========================

    @GetMapping("/{id}")
    public UserResponse getUserById(
            @PathVariable Long id
    ) {

        return convert(
                service.getUserById(id)
        );

    }





// =========================
// ADD USER
// SUPER ADMIN ONLY
// =========================

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PostMapping
    public UserResponse addUser(
            @RequestBody User user
    ) {

        return convert(
                service.save(user)
        );

    }





// =========================
// UPDATE USER
// SUPER ADMIN ONLY
// =========================

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PutMapping("/{id}")
    public UserResponse updateUser(

            @PathVariable Long id,

            @RequestBody User user

    ) {

        return convert(
                service.update(id, user)
        );

    }





// =========================
// ACTIVATE / DEACTIVATE ADMIN
// SUPER ADMIN ONLY
// =========================

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PutMapping("/{id}/toggle-status")
    public UserResponse toggleAdminStatus(

            @PathVariable Long id

    ) {

        return convert(
                service.toggleAdminStatus(id)
        );

    }





// =========================
// CHANGE ADMIN PASSWORD
// SUPER ADMIN ONLY
// =========================

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PutMapping("/{id}/password")
    public UserResponse changePassword(

            @PathVariable Long id,

            @RequestBody User user

    ) {

        return convert(

                service.changePassword(
                        id,
                        user.getPassword()
                )

        );

    }





// =========================
// DELETE USER
// SUPER ADMIN ONLY
// =========================

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @DeleteMapping("/{id}")
    public void deleteUser(
            @PathVariable Long id
    ) {

        service.delete(id);

    }





// =========================
// CONVERT ENTITY -> DTO
// =========================

    private UserResponse convert(User user) {

        return new UserResponse(

                user.getId(),

                user.getUsername(),

                user.getEmail(),

                user.getRole(),

                user.getActive()

        );

    }

}
