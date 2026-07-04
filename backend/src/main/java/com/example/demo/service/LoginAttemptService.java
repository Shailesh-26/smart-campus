package com.example.demo.service;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class LoginAttemptService {

    private static final int MAX_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;

    private static class Attempt {
        int count = 0;
        LocalDateTime lockedUntil = null;
    }

    private final ConcurrentHashMap<String, Attempt> attempts = new ConcurrentHashMap<>();

    public void loginFailed(String email) {
        Attempt a = attempts.computeIfAbsent(email, k -> new Attempt());
        a.count++;
        if (a.count >= MAX_ATTEMPTS) {
            a.lockedUntil = LocalDateTime.now().plusMinutes(LOCK_MINUTES);
        }
    }

    public void loginSucceeded(String email) {
        attempts.remove(email);
    }

    public boolean isLocked(String email) {
        Attempt a = attempts.get(email);
        if (a == null || a.lockedUntil == null) return false;
        if (LocalDateTime.now().isAfter(a.lockedUntil)) {
            attempts.remove(email); // lock expired — reset
            return false;
        }
        return true;
    }

    public long getRemainingLockSeconds(String email) {
        Attempt a = attempts.get(email);
        if (a == null || a.lockedUntil == null) return 0;
        long seconds = java.time.Duration.between(LocalDateTime.now(), a.lockedUntil).getSeconds();
        return Math.max(seconds, 0);
    }
}