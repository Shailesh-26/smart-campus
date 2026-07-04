package com.example.demo.controller;

import com.example.demo.model.Room;
import com.example.demo.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/rooms")
public class RoomController {

    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    @GetMapping
    public ResponseEntity<List<Room>> getAll() {
        return ResponseEntity.ok(roomService.getAllRooms());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Room> getById(@PathVariable Long id) {
        return ResponseEntity.ok(roomService.getRoomById(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Room> create(@Valid @RequestBody Room room, Authentication auth) {
        return ResponseEntity.ok(roomService.saveRoom(room, auth.getName()));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Room> update(
            @PathVariable Long id,
            @Valid @RequestBody Room room,
            Authentication auth
    ) {
        return ResponseEntity.ok(roomService.updateRoom(id, room, auth.getName()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication auth) {
        roomService.deleteRoom(id, auth.getName());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/maintenance")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Room> toggleMaintenance(
            @PathVariable Long id,
            @RequestParam boolean block,
            Authentication auth
    ) {
        return ResponseEntity.ok(roomService.toggleMaintenance(id, block, auth.getName()));
    }
}