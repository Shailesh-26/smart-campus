package com.example.demo.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.model.Role;
import com.example.demo.model.User;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.AuditLogService;
import com.example.demo.service.UserService;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserRepository userRepository;
    private final UserService userService;
    private final AuditLogService auditLogService;

    public UserController(UserRepository userRepository,
                          UserService userService,
                          AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.userService    = userService;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN')")
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @PutMapping("/{id}/role")
    @PreAuthorize("hasAuthority('ADMIN')")
    public User updateUserRole(
            @PathVariable Long id,
            @RequestParam Role role,
            Authentication auth
    ) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Role oldRole = user.getRole();
        user.setRole(role);
        User saved = userRepository.save(user);

        try {
            User admin = userRepository.findByEmail(auth.getName()).orElse(null);
            if (admin != null) {
                auditLogService.log(admin, "ROLE_CHANGED",
                    "Changed " + user.getEmail() + "'s role from " + oldRole + " to " + role);
            }
        } catch (Exception e) {
            System.err.println(">>> AUDIT LOG FAILED: " + e.getMessage());
        }

        return saved;
    }

    @GetMapping("/me")
    public ResponseEntity<User> getMe(Authentication auth) {
        User user = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return ResponseEntity.ok(user);
    }

    @PutMapping("/me/name")
    public ResponseEntity<User> updateName(
            @RequestBody Map<String, String> body,
            Authentication auth
    ) {
        User updated = userService.updateName(auth.getName(), body.get("name"));
        return ResponseEntity.ok(updated);
    }

    @PutMapping("/me/password")
    public ResponseEntity<Void> updatePassword(
            @RequestBody Map<String, String> body,
            Authentication auth
    ) {
        userService.updatePassword(
            auth.getName(),
            body.get("currentPassword"),
            body.get("newPassword")
        );
        return ResponseEntity.ok().build();
    }
}