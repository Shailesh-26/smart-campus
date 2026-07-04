package com.example.demo.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.exception.RoomNotFoundException;
import com.example.demo.model.NotificationType;
import com.example.demo.model.Role;
import com.example.demo.model.Room;
import com.example.demo.model.User;
import com.example.demo.model.WaitlistEntry;
import com.example.demo.repository.BookingRepository;
import com.example.demo.repository.RoomRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.repository.WaitlistRepository;

@Service
public class WaitlistService {

    private final WaitlistRepository waitlistRepository;
    private final RoomRepository roomRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public WaitlistService(
            WaitlistRepository waitlistRepository,
            RoomRepository roomRepository,
            BookingRepository bookingRepository,
            UserRepository userRepository,
            NotificationService notificationService
    ) {
        this.waitlistRepository = waitlistRepository;
        this.roomRepository = roomRepository;
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public WaitlistEntry joinWaitlist(Long roomId, String email) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new RoomNotFoundException(roomId));

        boolean busy = bookingRepository.isRoomCurrentlyBusy(roomId, LocalDateTime.now());
        if (!busy && !room.isUnderMaintenance()) {
            throw new IllegalStateException(
                "Room " + room.getRoomNumber() + " is already available — no need to join the waitlist"
            );
        }

        if (waitlistRepository.existsByRoomIdAndUserEmail(roomId, email)) {
            throw new IllegalStateException("You're already on the waitlist for this room");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        WaitlistEntry saved = waitlistRepository.save(new WaitlistEntry(room, user));

        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            notificationService.notify(
                admin,
                NotificationType.WAITLIST_JOINED,
                user.getEmail() + " joined the waitlist for Room " + room.getRoomNumber(),
                "/admin/waitlist"
            );
        }

        return saved;
    }

    // ✅ FIX (#2): this derived delete query (deleteByRoomIdAndUserEmail)
    // requires an explicit transaction boundary — without @Transactional here,
    // Spring Data JPA throws "No EntityManager with actual transaction
    // available for current thread" on every call.
    @Transactional
    public void leaveWaitlist(Long roomId, String email) {
        if (!waitlistRepository.existsByRoomIdAndUserEmail(roomId, email)) {
            throw new ResourceNotFoundException("You're not on the waitlist for this room");
        }
        waitlistRepository.deleteByRoomIdAndUserEmail(roomId, email);
    }

    public List<WaitlistEntry> getMyWaitlist(String email) {
        return waitlistRepository.findByUserEmail(email);
    }

    public List<WaitlistEntry> getAllWaitlistEntries() {
        return waitlistRepository.findAllByOrderByRoomIdAscJoinedAtAsc();
    }

    @Transactional
    public void adminRemoveEntry(Long entryId) {
        WaitlistEntry entry = waitlistRepository.findById(entryId)
                .orElseThrow(() -> new ResourceNotFoundException("Waitlist entry not found"));
        waitlistRepository.delete(entry);
    }

    @Transactional
    public void recheckRoomAvailability(Long roomId) {
        Room room = roomRepository.findById(roomId).orElse(null);
        if (room == null || room.isUnderMaintenance()) return;
        if (bookingRepository.isRoomCurrentlyBusy(roomId, LocalDateTime.now())) return;

        handleRoomBecameAvailable(room);
    }

    private void handleRoomBecameAvailable(Room room) {
        List<WaitlistEntry> queue = waitlistRepository.findByRoomIdOrderByJoinedAtAsc(room.getId());

        if (!queue.isEmpty()) {
            WaitlistEntry front = queue.get(0);
            notificationService.notify(
                front.getUser(),
                NotificationType.ROOM_AVAILABLE,
                "Room " + room.getRoomNumber() + " is now available — you were first in line!",
                "/rooms"
            );
            waitlistRepository.delete(front);
        } else {
            for (User u : userRepository.findAll()) {
                notificationService.notify(
                    u,
                    NotificationType.ROOM_AVAILABLE,
                    "Room " + room.getRoomNumber() + " is now available.",
                    "/rooms"
                );
            }
        }
    }

    @Transactional
    @Scheduled(fixedDelay = 60_000)
    public void checkWaitlistedRoomsForAvailability() {
        for (Long roomId : waitlistRepository.findDistinctRoomIds()) {
            recheckRoomAvailability(roomId);
        }
    }
}