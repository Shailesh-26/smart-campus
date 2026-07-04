package com.example.demo.service;

import com.example.demo.model.Booking;
import com.example.demo.model.BookingStatus;
import com.example.demo.model.NotificationType;
import com.example.demo.repository.BookingRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ReminderService {

    private final BookingRepository bookingRepository;
    private final EmailService emailService;
    private final NotificationService notificationService;

    private final Set<Long> remindedBookingIds = ConcurrentHashMap.newKeySet();

    private static final DateTimeFormatter FORMATTER =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    public ReminderService(BookingRepository bookingRepository,
                           EmailService emailService,
                           NotificationService notificationService) {
        this.bookingRepository = bookingRepository;
        this.emailService      = emailService;
        this.notificationService = notificationService;
    }

    // ✅ CHANGED: window tightened to 8–12 minutes before start (was 25–35)
    @Scheduled(fixedDelay = 60_000)
    public void sendUpcomingBookingReminders() {
        LocalDateTime now         = LocalDateTime.now();
        LocalDateTime windowStart = now.plusMinutes(8);
        LocalDateTime windowEnd   = now.plusMinutes(12);

        List<Booking> upcoming = bookingRepository
                .findByStatusAndStartTimeBetween(BookingStatus.APPROVED, windowStart, windowEnd);

        for (Booking booking : upcoming) {
            if (remindedBookingIds.contains(booking.getId())) {
                continue;
            }

            try {
                emailService.sendBookingReminder(
                    booking.getBookedBy().getEmail(),
                    booking.getRoom().getRoomNumber(),
                    booking.getStartTime().format(FORMATTER),
                    booking.getEndTime().format(FORMATTER)
                );

                // ✅ NEW: in-app notification alongside the email
                notificationService.notify(
                    booking.getBookedBy(),
                    NotificationType.BOOKING_REMINDER,
                    "Your booking for Room " + booking.getRoom().getRoomNumber() + " starts in about 10 minutes.",
                    "/my-bookings"
                );

                remindedBookingIds.add(booking.getId());

                System.out.println(">>> REMINDER sent to "
                    + booking.getBookedBy().getEmail()
                    + " for booking #" + booking.getId()
                    + " starting at " + booking.getStartTime().format(FORMATTER));

            } catch (Exception e) {
                System.err.println(">>> REMINDER FAILED for booking #"
                    + booking.getId() + ": " + e.getMessage());
            }
        }
    }
}