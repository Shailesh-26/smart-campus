package com.example.demo.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.dto.SignupRequest;
import com.example.demo.exception.AccountLockedException;
import com.example.demo.exception.EmailNotVerifiedException;
import com.example.demo.exception.InvalidCredentialsException;
import com.example.demo.exception.InvalidRoleException;
import com.example.demo.exception.InvalidTokenException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.model.Role;
import com.example.demo.model.User;
import com.example.demo.model.VerificationToken;
import com.example.demo.repository.UserRepository;
import com.example.demo.repository.VerificationTokenRepository;
import com.example.demo.security.JwtUtil;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final VerificationTokenRepository verificationTokenRepository;
    private final EmailService emailService;
    private final LoginAttemptService loginAttemptService;

    private static final int TOKEN_EXPIRY_HOURS = 24;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            VerificationTokenRepository verificationTokenRepository,
            EmailService emailService,
            LoginAttemptService loginAttemptService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.verificationTokenRepository = verificationTokenRepository;
        this.emailService = emailService;
        this.loginAttemptService = loginAttemptService;
    }

    // ✅ CHANGED: now creates the user unverified and sends a verification email
    @Transactional
    public User signup(SignupRequest request) {
        Role requestedRole = request.getRole();

        if (requestedRole != Role.STUDENT && requestedRole != Role.TEACHER) {
            throw new InvalidRoleException(
                "Self-registration is only allowed as STUDENT or TEACHER"
            );
        }

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setRole(requestedRole);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setEmailVerified(false);

        User saved = userRepository.save(user);

        issueAndSendVerificationToken(saved);

        return saved;
    }

    // ✅ CHANGED: checks lockout, then verification status, on top of the
    // existing credential check
    public String login(String email, String password) {
        if (loginAttemptService.isLocked(email)) {
            long remaining = loginAttemptService.getRemainingLockSeconds(email);
            long minutes = Math.max(1, remaining / 60);
            throw new AccountLockedException(
                "Too many failed attempts. Try again in " + minutes + " minute(s)."
            );
        }

        User user = userRepository.findByEmail(email).orElse(null);

        if (user == null || !passwordEncoder.matches(password, user.getPassword())) {
            loginAttemptService.loginFailed(email);
            throw new InvalidCredentialsException("Invalid email or password");
        }

        // Credentials were correct — don't penalize the lockout counter for this
        loginAttemptService.loginSucceeded(email);

        if (!user.isEmailVerified()) {
            throw new EmailNotVerifiedException("Please verify your email before logging in");
        }

        return jwtUtil.generateToken(user.getEmail(), user.getRole().name());
    }

    // ✅ NEW
    @Transactional
    public void verifyEmail(String token) {
        VerificationToken vt = verificationTokenRepository.findByToken(token)
                .orElseThrow(() -> new InvalidTokenException("Invalid or already-used verification link"));

        if (vt.isExpired()) {
            verificationTokenRepository.delete(vt);
            throw new InvalidTokenException("This verification link has expired — please request a new one");
        }

        User user = vt.getUser();
        user.setEmailVerified(true);
        userRepository.save(user);
        verificationTokenRepository.delete(vt);
    }

    // ✅ NEW
    @Transactional
    public void resendVerification(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("No account found with that email"));

        if (user.isEmailVerified()) {
            throw new IllegalStateException("This email is already verified — you can log in");
        }

        List<VerificationToken> existing = verificationTokenRepository.findByUser(user);
        verificationTokenRepository.deleteAll(existing);

        issueAndSendVerificationToken(user);
    }

    private void issueAndSendVerificationToken(User user) {
        String token = UUID.randomUUID().toString();
        VerificationToken vt = new VerificationToken(
            token, user, LocalDateTime.now().plusHours(TOKEN_EXPIRY_HOURS)
        );
        verificationTokenRepository.save(vt);

        try {
            emailService.sendVerificationEmail(user.getEmail(), user.getName(), token);
        } catch (Exception e) {
            System.err.println(">>> VERIFICATION EMAIL FAILED: " + e.getMessage());
        }
    }
}