package com.example.demo.service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.example.demo.exception.ForbiddenActionException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.exception.RoomNotFoundException;
import com.example.demo.model.Booking;
import com.example.demo.model.BookingStatus;
import com.example.demo.model.NotificationType;
import com.example.demo.model.Role;
import com.example.demo.model.Room;
import com.example.demo.model.User;
import com.example.demo.repository.BookingRepository;
import com.example.demo.repository.RoomRepository;
import com.example.demo.repository.UserRepository;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final NotificationService notificationService;
    private final WaitlistService waitlistService;
    private final AuditLogService auditLogService;

    private static final DateTimeFormatter FORMATTER =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    public BookingService(
            BookingRepository bookingRepository,
            RoomRepository roomRepository,
            UserRepository userRepository,
            EmailService emailService,
            NotificationService notificationService,
            WaitlistService waitlistService,
            AuditLogService auditLogService
    ) {
        this.bookingRepository = bookingRepository;
        this.roomRepository    = roomRepository;
        this.userRepository    = userRepository;
        this.emailService      = emailService;
        this.notificationService = notificationService;
        this.waitlistService = waitlistService;
        this.auditLogService = auditLogService;
    }

    public Booking createBooking(Long roomId, Booking booking, String email) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new RoomNotFoundException(roomId));

        if (room.isUnderMaintenance()) {
            throw new IllegalStateException("This room is currently under maintenance and cannot be booked");
        }

        LocalDateTime start = booking.getStartTime();
        LocalDateTime end = booking.getEndTime();

        if (!end.isAfter(start)) {
            throw new IllegalArgumentException("End time must be after start time");
        }
        if (start.isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Cannot create a booking in the past");
        }

        if (hasConflict(roomId, start, end)) {
            throw new IllegalStateException("Booking conflict — another approved booking exists for this room and time");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        booking.setRoom(room);
        booking.setBookedBy(user);

        // ✅ FIX: admin-created bookings are auto-approved — an admin
        // shouldn't have to approve their own booking request.
        boolean isAdmin = user.getRole() == Role.ADMIN;
        booking.setStatus(isAdmin ? BookingStatus.APPROVED : BookingStatus.PENDING);

        Booking saved = bookingRepository.save(booking);

        try {
            emailService.sendBookingConfirmation(
                user.getEmail(),
                room.getRoomNumber(),
                saved.getStartTime().format(FORMATTER),
                saved.getEndTime().format(FORMATTER),
                saved.getPurpose()
            );
        } catch (Exception e) {
            System.err.println(">>> CONFIRMATION EMAIL FAILED: " + e.getMessage());
        }

        // ✅ CHANGED: only notify other admins if this actually needs their
        // review — an auto-approved admin booking doesn't.
        if (!isAdmin) {
            try {
                for (User admin : userRepository.findByRole(Role.ADMIN)) {
                    notificationService.notify(
                        admin,
                        NotificationType.NEW_BOOKING_REQUEST,
                        user.getEmail() + " requested Room " + room.getRoomNumber() + " — awaiting your review.",
                        "/admin-bookings"
                    );
                }
            } catch (Exception e) {
                System.err.println(">>> ADMIN NOTIFICATION FAILED: " + e.getMessage());
            }
        }

        return saved;
    }

    public List<Booking> getAllBookings() {
        return bookingRepository.findAll();
    }

    public Page<Booking> getAllBookingsPaged(
            int page,
            int size,
            String sortBy,
            String sortDir,
            String query
    ) {
        Sort sort = sortDir.equalsIgnoreCase("asc")
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();

        Pageable pageable = PageRequest.of(page, size, sort);

        if (query != null && !query.trim().isEmpty()) {
            return bookingRepository.searchPaged(query.trim(), pageable);
        }

        return bookingRepository.findAll(pageable);
    }

    public List<Booking> getBookingsByEmail(String email) {
        return bookingRepository.findByBookedByEmail(email);
    }

    public List<Booking> getBookingsByRoom(Long roomId) {
        return bookingRepository.findByRoomId(roomId);
    }

    private boolean hasConflict(Long roomId, LocalDateTime start, LocalDateTime end) {
        return bookingRepository.existsConflictingBooking(roomId, start, end);
    }

    public Booking approveBooking(Long bookingId, String adminEmail) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new IllegalStateException("Only PENDING bookings can be approved");
        }

        boolean conflict = bookingRepository.existsConflictingBooking(
                booking.getRoom().getId(),
                booking.getStartTime(),
                booking.getEndTime()
        );

        if (conflict) {
            throw new IllegalStateException(
                "Cannot approve — another booking is already approved for this slot"
            );
        }

        booking.setStatus(BookingStatus.APPROVED);
        Booking saved = bookingRepository.save(booking);

        try {
            emailService.sendBookingApproved(
                booking.getBookedBy().getEmail(),
                booking.getRoom().getRoomNumber(),
                booking.getStartTime().format(FORMATTER),
                booking.getEndTime().format(FORMATTER)
            );
        } catch (Exception e) {
            System.err.println(">>> EMAIL FAILED: " + e.getMessage());
            e.printStackTrace();
        }

        try {
            notificationService.notify(
                booking.getBookedBy(),
                NotificationType.BOOKING_APPROVED,
                "Your booking for Room " + booking.getRoom().getRoomNumber() + " has been approved.",
                "/my-bookings"
            );
        } catch (Exception e) {
            System.err.println(">>> NOTIFICATION FAILED: " + e.getMessage());
        }

        logAdminAction(adminEmail, "BOOKING_APPROVED",
            "Approved booking #" + booking.getId() + " for Room " + booking.getRoom().getRoomNumber()
            + " (requested by " + booking.getBookedBy().getEmail() + ")");

        return saved;
    }

    public Booking rejectBooking(Long bookingId, String adminEmail) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new IllegalStateException("Only PENDING bookings can be rejected");
        }

        booking.setStatus(BookingStatus.REJECTED);
        Booking saved = bookingRepository.save(booking);

        try {
            emailService.sendBookingRejected(
                booking.getBookedBy().getEmail(),
                booking.getRoom().getRoomNumber(),
                booking.getStartTime().format(FORMATTER),
                booking.getEndTime().format(FORMATTER)
            );
        } catch (Exception e) {
            System.err.println("Email send failed: " + e.getMessage());
        }

        try {
            notificationService.notify(
                booking.getBookedBy(),
                NotificationType.BOOKING_REJECTED,
                "Your booking for Room " + booking.getRoom().getRoomNumber() + " was rejected.",
                "/my-bookings"
            );
        } catch (Exception e) {
            System.err.println(">>> NOTIFICATION FAILED: " + e.getMessage());
        }

        logAdminAction(adminEmail, "BOOKING_REJECTED",
            "Rejected booking #" + booking.getId() + " for Room " + booking.getRoom().getRoomNumber()
            + " (requested by " + booking.getBookedBy().getEmail() + ")");

        return saved;
    }

    public void cancelBooking(Long bookingId, String email, String role) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        boolean isOwner = booking.getBookedBy().getEmail().equals(email);

        if (!isOwner && !role.equals("ADMIN")) {
            throw new ForbiddenActionException("You don't have permission to cancel this booking");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new IllegalStateException("Booking is already cancelled");
        }

        BookingStatus previousStatus = booking.getStatus();
        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        if (!isOwner && role.equals("ADMIN")) {
            logAdminAction(email, "BOOKING_CANCELLED_BY_ADMIN",
                "Cancelled booking #" + booking.getId() + " for Room " + booking.getRoom().getRoomNumber()
                + " (originally booked by " + booking.getBookedBy().getEmail() + ")");
        }

        if (previousStatus == BookingStatus.APPROVED) {
            try {
                waitlistService.recheckRoomAvailability(booking.getRoom().getId());
            } catch (Exception e) {
                System.err.println(">>> WAITLIST RECHECK FAILED: " + e.getMessage());
            }
        }
    }

    public List<Booking> getUpcomingBookings() {
        LocalDateTime now      = LocalDateTime.now();
        LocalDateTime tomorrow = now.plusDays(1);
        return bookingRepository.findByStartTimeBetween(now, tomorrow);
    }

    public String getMostBookedRoom() {
        return bookingRepository.findMostBookedRoom();
    }

    // ✅ NEW — walks forward through this room's approved bookings to find
    // the first gap big enough to fit the requested duration.
    public LocalDateTime findNextAvailableSlot(Long roomId, LocalDateTime after, long durationMinutes) {
        List<Booking> approved = bookingRepository.findByRoomId(roomId).stream()
                .filter(b -> b.getStatus() == BookingStatus.APPROVED)
                .filter(b -> b.getEndTime().isAfter(after))
                .sorted(Comparator.comparing(Booking::getStartTime))
                .toList();

        LocalDateTime candidate = after;
        for (Booking b : approved) {
            LocalDateTime candidateEnd = candidate.plusMinutes(durationMinutes);
            if (!candidateEnd.isAfter(b.getStartTime())) {
                return candidate;
            }
            if (b.getEndTime().isAfter(candidate)) {
                candidate = b.getEndTime();
            }
        }
        return candidate;
    }

    private void logAdminAction(String adminEmail, String action, String description) {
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