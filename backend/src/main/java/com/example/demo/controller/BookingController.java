package com.example.demo.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.model.Booking;
import com.example.demo.service.BookingService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/room/{roomId}")
    public ResponseEntity<Booking> create(
            @PathVariable Long roomId,
            @Valid @RequestBody Booking booking,
            Authentication auth
    ) {
        return ResponseEntity.ok(
            bookingService.createBooking(roomId, booking, auth.getName())
        );
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<List<Booking>> getAll() {
        return ResponseEntity.ok(bookingService.getAllBookings());
    }

    @GetMapping("/paged")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Page<Booking>> getPaged(
            @RequestParam(defaultValue = "0")  int    page,
            @RequestParam(defaultValue = "10") int    size,
            @RequestParam(defaultValue = "startTime") String sortBy,
            @RequestParam(defaultValue = "desc")      String sortDir,
            @RequestParam(defaultValue = "")          String query
    ) {
        return ResponseEntity.ok(
            bookingService.getAllBookingsPaged(page, size, sortBy, sortDir, query)
        );
    }

    @GetMapping("/my")
    public ResponseEntity<List<Booking>> getMy(Authentication auth) {
        return ResponseEntity.ok(
            bookingService.getBookingsByEmail(auth.getName())
        );
    }

    // ✅ NEW — smart conflict suggestion
    @GetMapping("/room/{roomId}/next-available")
    public ResponseEntity<Map<String, String>> getNextAvailable(
            @PathVariable Long roomId,
            @RequestParam String afterTime,
            @RequestParam long durationMinutes
    ) {
        LocalDateTime after = LocalDateTime.parse(afterTime);
        LocalDateTime nextSlot = bookingService.findNextAvailableSlot(roomId, after, durationMinutes);
        return ResponseEntity.ok(Map.of("nextAvailable", nextSlot.toString()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancel(
            @PathVariable Long id,
            Authentication auth
    ) {
        String role = auth.getAuthorities()
                .iterator().next().getAuthority();
        bookingService.cancelBooking(id, auth.getName(), role);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Booking> approve(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(bookingService.approveBooking(id, auth.getName()));
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Booking> reject(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(bookingService.rejectBooking(id, auth.getName()));
    }
}