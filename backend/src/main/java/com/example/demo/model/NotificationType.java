package com.example.demo.model;

public enum NotificationType {
    BOOKING_APPROVED,
    BOOKING_REJECTED,
    BOOKING_REMINDER,
    NEW_BOOKING_REQUEST, // ✅ NEW — admin alert when a booking is created
    WAITLIST_JOINED,
    ROOM_AVAILABLE,
    GENERAL
}