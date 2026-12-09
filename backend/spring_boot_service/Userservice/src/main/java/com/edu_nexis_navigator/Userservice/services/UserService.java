package com.edu_nexis_navigator.Userservice.services;

import com.edu_nexis_navigator.Userservice.dto.*;
import com.edu_nexis_navigator.Userservice.entity.PasswordResetTokenEntity;
import com.edu_nexis_navigator.Userservice.entity.UserEntity;
import com.edu_nexis_navigator.Userservice.exception.UserAlreadyExistsException;
import com.edu_nexis_navigator.Userservice.exception.UserNotFoundException;
import com.edu_nexis_navigator.Userservice.repository.PasswordResetTokenRepository;
import com.edu_nexis_navigator.Userservice.repository.UserRepository;
import com.edu_nexis_navigator.Userservice.security.JwtUtil;
import com.edu_nexis_navigator.Userservice.security.TokenBlacklistService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

@Service
public class UserService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtils;
    private final AuthenticationManager authenticationManager;
    private final TokenBlacklistService tokenBlacklistService;
    private final PasswordResetTokenRepository tokenRepository;
    private final EmailService emailService;
    private final long expirationMinutes;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtils,
            AuthenticationManager authenticationManager,
            TokenBlacklistService tokenBlacklistService,
            PasswordResetTokenRepository tokenRepository,
            EmailService emailService,
            @Value("${app.password-reset.expiration-minutes:2}") long expirationMinutes) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtils = jwtUtils;
        this.authenticationManager = authenticationManager;
        this.tokenBlacklistService = tokenBlacklistService;
        this.tokenRepository = tokenRepository;
        this.emailService = emailService;
        this.expirationMinutes = expirationMinutes;
    }

    public RegisterResponse registerUser(RegisterRequest request) {
        if (request.password() != null && request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Password must not exceed 72 bytes");
        }
        if (userRepository.existsByUsername(request.username())) {
            throw new UserAlreadyExistsException("Error: Username is already taken!");
        }
        if (userRepository.existsByEmail(request.email())) {
            throw new UserAlreadyExistsException("Error: Email is already in use!");
        }

        UserEntity user = new UserEntity();
        user.setUsername(request.username());
        user.setEmail(request.email());
        user.setPassword(passwordEncoder.encode(request.password()));

        userRepository.save(user);

        return new RegisterResponse("User registered successfully!", user.getUsername(), user.getEmail());
    }

    public LoginResponse loginUser(LoginRequest request) {
        if (request.password() != null && request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new BadCredentialsException("Invalid username or password");
        }
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password())
        );

        String token = jwtUtils.generateToken(request.username());
        return new LoginResponse(token, request.username());
    }

    public void logout(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new IllegalArgumentException("Authorization header with Bearer token is required for logout");
        }
        String token = authHeader.substring(7);
        if (jwtUtils.validateJwtToken(token)) {
            Date expiration = jwtUtils.getExpirationDateFromToken(token);
            if (expiration != null) {
                tokenBlacklistService.blacklistToken(token, expiration);
            }
        }
        SecurityContextHolder.clearContext();
    }

    public UserProfileResponse getUserProfile(String username) {
        if (username == null || username.trim().isEmpty()) {
            throw new BadCredentialsException("Unauthenticated or invalid user identity");
        }
        UserEntity user = userRepository.findByUsername(username)
                .orElseThrow(() -> new UserNotFoundException("User not found with username: " + username));
        return new UserProfileResponse(user.getUsername(), user.getEmail());
    }

    public UserEntity getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found with id: " + id));
    }

    private String generateSixDigitOtp() {
        int code = 100000 + SECURE_RANDOM.nextInt(900000);
        return String.valueOf(code);
    }

    @Transactional
    public MessageResponse requestPasswordReset(ForgotPasswordRequest request) {
        UserEntity user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new UserNotFoundException("User not found with email: " + request.email()));

        tokenRepository.deleteByUser(user);

        String otpCode = generateSixDigitOtp();
        Instant expiryTime = Instant.now().plus(expirationMinutes, ChronoUnit.MINUTES);

        PasswordResetTokenEntity resetToken = new PasswordResetTokenEntity(
                otpCode,
                user,
                expiryTime,
                false
        );
        tokenRepository.save(resetToken);

        emailService.sendPasswordResetEmail(user.getEmail(), user.getUsername(), otpCode, expirationMinutes);

        return new MessageResponse("6-digit verification OTP sent to your email. Valid for " + expirationMinutes + " minutes.");
    }

    @Transactional
    public MessageResponse resetPassword(ResetPasswordRequest request) {
        PasswordResetTokenEntity resetToken = tokenRepository.findByToken(request.token().trim())
                .orElseThrow(() -> new RuntimeException("Invalid 6-digit OTP code"));

        if (resetToken.isUsed()) {
            throw new RuntimeException("This OTP code has already been used");
        }

        if (resetToken.isExpired()) {
            throw new RuntimeException("OTP code has expired. Please request a new one.");
        }

        UserEntity user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        resetToken.setUsed(true);
        tokenRepository.save(resetToken);

        return new MessageResponse("Password has been reset successfully.");
    }
}