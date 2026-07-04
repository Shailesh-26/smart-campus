package com.example.demo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.model.WaitlistEntry;
import com.example.demo.service.WaitlistService;

@RestController
@RequestMapping("/waitlist")
public class WaitlistController {

    private final WaitlistService waitlistService;

    public WaitlistController(WaitlistService waitlistService) {
        this.waitlistService = waitlistService;
    }

    @PostMapping("/room/{roomId}")
    public ResponseEntity<WaitlistEntry> join(@PathVariable Long roomId, Authentication auth) {
        return ResponseEntity.ok(waitlistService.joinWaitlist(roomId, auth.getName()));
    }

    @DeleteMapping("/room/{roomId}")
    public ResponseEntity<Void> leave(@PathVariable Long roomId, Authentication auth) {
        waitlistService.leaveWaitlist(roomId, auth.getName());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/my")
    public ResponseEntity<List<WaitlistEntry>> getMy(Authentication auth) {
        return ResponseEntity.ok(waitlistService.getMyWaitlist(auth.getName()));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<List<WaitlistEntry>> getAll() {
        return ResponseEntity.ok(waitlistService.getAllWaitlistEntries());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Void> adminRemove(@PathVariable Long id) {
        waitlistService.adminRemoveEntry(id);
        return ResponseEntity.noContent().build();
    }
}