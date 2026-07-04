package com.example.demo.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.example.demo.exception.RoomNotFoundException;
import com.example.demo.model.Room;
import com.example.demo.model.User;
import com.example.demo.repository.BookingRepository;
import com.example.demo.repository.RoomRepository;
import com.example.demo.repository.UserRepository;
@Service
public class RoomService {

    private final RoomRepository roomRepository;
    private final BookingRepository bookingRepository;
    private final WaitlistService waitlistService;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public RoomService(
        RoomRepository roomRepository,
        BookingRepository bookingRepository,
        WaitlistService waitlistService,
        UserRepository userRepository,
        AuditLogService auditLogService
) {
    this.roomRepository = roomRepository;
    this.bookingRepository = bookingRepository;
    this.waitlistService = waitlistService;
    this.userRepository = userRepository;
    this.auditLogService = auditLogService;
}

    public List<Room> getAllRooms() {
        return roomRepository.findAll();
    }

    public Room saveRoom(Room room, String adminEmail) {
        Room saved = roomRepository.save(room);
        logAction(adminEmail, "ROOM_CREATED",
            "Created Room " + saved.getRoomNumber() + " (capacity " + saved.getCapacity() + ")");
        return saved;
    }

    public Room getRoomById(Long id) {
        return roomRepository.findById(id)
                .orElseThrow(() -> new RoomNotFoundException(id));
    }

    public Room updateRoom(Long id, Room updatedRoom, String adminEmail) {
        Room existing = getRoomById(id);
        String oldNumber = existing.getRoomNumber();
        existing.setRoomNumber(updatedRoom.getRoomNumber());
        existing.setCapacity(updatedRoom.getCapacity());
        existing.setAmenities(updatedRoom.getAmenities()); // ✅ NEW
        Room saved = roomRepository.save(existing);
        logAction(adminEmail, "ROOM_UPDATED",
            "Updated Room " + oldNumber + " → " + saved.getRoomNumber() + " (capacity " + saved.getCapacity() + ")");
        return saved;
    }

    public void deleteRoom(Long id, String adminEmail) {
    Room room = getRoomById(id);

    if (bookingRepository.existsByRoomId(id)) {
        throw new IllegalStateException("Cannot delete this room because it has booking history.");
    }

    roomRepository.delete(room);
    logAction(adminEmail, "ROOM_DELETED", "Deleted Room " + room.getRoomNumber());
}

    public Room toggleMaintenance(Long id, boolean block, String adminEmail) {
        Room room = getRoomById(id);
        room.setUnderMaintenance(block);
        Room saved = roomRepository.save(room);

        logAction(adminEmail, block ? "ROOM_MAINTENANCE_ON" : "ROOM_MAINTENANCE_OFF",
            "Room " + room.getRoomNumber() + (block ? " marked under maintenance" : " marked available"));

        if (!block) {
            try {
                waitlistService.recheckRoomAvailability(id);
            } catch (Exception e) {
                System.err.println(">>> WAITLIST RECHECK FAILED: " + e.getMessage());
            }
        }

        return saved;
    }

    private void logAction(String adminEmail, String action, String description) {
        try {
            User admin = userRepository.findByEmail(adminEmail).orElse(null);
            if (admin != null) {
                auditLogService.log(admin, action, description);
            }
        } catch (Exception e) {
            System.err.println(">>> AUDIT LOG FAILED: " + e.getMessage());
        }
    }
}