package com.edu_nexis_navigator.Userservice.services;

import com.edu_nexis_navigator.Userservice.dto.ForgotPasswordRequest;
import com.edu_nexis_navigator.Userservice.dto.LoginRequest;
import com.edu_nexis_navigator.Userservice.dto.LoginResponse;
import com.edu_nexis_navigator.Userservice.dto.MessageResponse;
import com.edu_nexis_navigator.Userservice.dto.RegisterRequest;
import com.edu_nexis_navigator.Userservice.dto.RegisterResponse;
import com.edu_nexis_navigator.Userservice.dto.ResetPasswordRequest;
import com.edu_nexis_navigator.Userservice.dto.UserProfileResponse;
import com.edu_nexis_navigator.Userservice.entity.PasswordResetTokenEntity;
import com.edu_nexis_navigator.Userservice.entity.UserEntity;
import com.edu_nexis_navigator.Userservice.exception.UserAlreadyExistsException;
import com.edu_nexis_navigator.Userservice.exception.UserNotFoundException;
import com.edu_nexis_navigator.Userservice.repository.PasswordResetTokenRepository;
import com.edu_nexis_navigator.Userservice.repository.UserRepository;
import com.edu_nexis_navigator.Userservice.security.JwtUtil;
import com.edu_nexis_navigator.Userservice.security.TokenBlacklistService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    private static final long RESET_EXPIRATION_MINUTES = 2L;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtUtil jwtUtil;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private TokenBlacklistService tokenBlacklistService;

    @Mock
    private PasswordResetTokenRepository tokenRepository;

    @Mock
    private EmailService emailService;

    private UserService userService;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
        userService = new UserService(
                userRepository,
                passwordEncoder,
                jwtUtil,
                authenticationManager,
                tokenBlacklistService,
                tokenRepository,
                emailService,
                RESET_EXPIRATION_MINUTES
        );
    }

    @Test
    @DisplayName("Should successfully register a new user")
    void shouldRegisterNewUserSuccessfully() {
        RegisterRequest request = new RegisterRequest("testuser", "test@example.com", "securePassword123");

        when(userRepository.existsByUsername(request.username())).thenReturn(false);
        when(userRepository.existsByEmail(request.email())).thenReturn(false);
        when(passwordEncoder.encode(request.password())).thenReturn("encodedPassword");

        RegisterResponse response = userService.registerUser(request);

        assertNotNull(response);
        assertEquals("User registered successfully!", response.message());
        assertEquals("testuser", response.username());
        assertEquals("test@example.com", response.email());

        ArgumentCaptor<UserEntity> userCaptor = ArgumentCaptor.forClass(UserEntity.class);
        verify(userRepository).save(userCaptor.capture());
        assertEquals("testuser", userCaptor.getValue().getUsername());
        assertEquals("test@example.com", userCaptor.getValue().getEmail());
        assertEquals("encodedPassword", userCaptor.getValue().getPassword());
    }

    @Test
    @DisplayName("Should throw UserAlreadyExistsException when username is duplicate")
    void shouldThrowExceptionWhenUsernameAlreadyExists() {
        RegisterRequest request = new RegisterRequest("existinguser", "test@example.com", "password123");

        when(userRepository.existsByUsername(request.username())).thenReturn(true);

        UserAlreadyExistsException ex = assertThrows(UserAlreadyExistsException.class, () ->
                userService.registerUser(request)
        );
        assertEquals("Error: Username is already taken!", ex.getMessage());
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw UserAlreadyExistsException when email is duplicate")
    void shouldThrowExceptionWhenEmailAlreadyExists() {
        RegisterRequest request = new RegisterRequest("newuser", "existing@example.com", "password123");

        when(userRepository.existsByUsername(request.username())).thenReturn(false);
        when(userRepository.existsByEmail(request.email())).thenReturn(true);

        UserAlreadyExistsException ex = assertThrows(UserAlreadyExistsException.class, () ->
                userService.registerUser(request)
        );
        assertEquals("Error: Email is already in use!", ex.getMessage());
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw IllegalArgumentException when registration password exceeds 72 bytes")
    void shouldThrowExceptionWhenRegisterPasswordExceeds72Bytes() {
        String oversizedPassword = "A".repeat(73);
        RegisterRequest request = new RegisterRequest("user", "user@example.com", oversizedPassword);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                userService.registerUser(request)
        );
        assertEquals("Password must not exceed 72 bytes", ex.getMessage());
    }

    @Test
    @DisplayName("Should successfully authenticate and return JWT on login")
    void shouldLoginSuccessfully() {
        LoginRequest request = new LoginRequest("testuser", "password123");
        String fakeToken = "mocked.jwt.token";

        when(jwtUtil.generateToken(request.username())).thenReturn(fakeToken);

        LoginResponse response = userService.loginUser(request);

        assertNotNull(response);
        assertEquals(fakeToken, response.token());
        assertEquals("Bearer", response.type());
        assertEquals("testuser", response.username());
        verify(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));
    }

    @Test
    @DisplayName("Should throw BadCredentialsException on invalid credentials during login")
    void shouldThrowExceptionOnInvalidLoginCredentials() {
        LoginRequest request = new LoginRequest("testuser", "wrongPassword");

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        assertThrows(BadCredentialsException.class, () -> userService.loginUser(request));
    }

    @Test
    @DisplayName("Should reject login password exceeding 72 bytes before authentication")
    void shouldRejectOversizedLoginPassword() {
        String oversizedPassword = "A".repeat(73);
        LoginRequest request = new LoginRequest("testuser", oversizedPassword);

        assertThrows(BadCredentialsException.class, () -> userService.loginUser(request));
        verify(authenticationManager, never()).authenticate(any());
    }

    @Test
    @DisplayName("Should successfully logout and blacklist valid token")
    void shouldLogoutAndBlacklistToken() {
        String token = "valid.token.to.revoke";
        String authHeader = "Bearer " + token;
        Date expiry = new Date(System.currentTimeMillis() + 60000);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("testuser", null)
        );

        when(jwtUtil.validateJwtToken(token)).thenReturn(true);
        when(jwtUtil.getExpirationDateFromToken(token)).thenReturn(expiry);

        userService.logout(authHeader);

        verify(tokenBlacklistService).blacklistToken(token, expiry);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    @DisplayName("Should clear security context without blacklisting when logout token is invalid")
    void shouldClearContextWithoutBlacklistingWhenLogoutTokenInvalid() {
        String token = "invalid.or.expired.token";
        String authHeader = "Bearer " + token;
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("testuser", null)
        );

        when(jwtUtil.validateJwtToken(token)).thenReturn(false);

        userService.logout(authHeader);

        verify(tokenBlacklistService, never()).blacklistToken(anyString(), any());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    @DisplayName("Should throw IllegalArgumentException when logout header is invalid")
    void shouldThrowExceptionWhenLogoutHeaderIsInvalid() {
        assertThrows(IllegalArgumentException.class, () -> userService.logout(null));
        assertThrows(IllegalArgumentException.class, () -> userService.logout("InvalidHeader"));
        verify(tokenBlacklistService, never()).blacklistToken(anyString(), any());
    }

    @Test
    @DisplayName("Should retrieve user profile successfully")
    void shouldRetrieveUserProfileSuccessfully() {
        String username = "john";
        UserEntity user = new UserEntity();
        user.setUsername(username);
        user.setEmail("john@example.com");

        when(userRepository.findByUsername(username)).thenReturn(Optional.of(user));

        UserProfileResponse profile = userService.getUserProfile(username);

        assertNotNull(profile);
        assertEquals("john", profile.username());
        assertEquals("john@example.com", profile.email());
    }

    @Test
    @DisplayName("Should throw UserNotFoundException when profile user is missing from DB")
    void shouldThrowExceptionWhenProfileUserNotFound() {
        when(userRepository.findByUsername("unknown")).thenReturn(Optional.empty());

        assertThrows(UserNotFoundException.class, () -> userService.getUserProfile("unknown"));
    }

    @Test
    @DisplayName("Should throw BadCredentialsException when profile username is null or blank")
    void shouldThrowExceptionWhenProfileUsernameBlank() {
        assertThrows(BadCredentialsException.class, () -> userService.getUserProfile(null));
        assertThrows(BadCredentialsException.class, () -> userService.getUserProfile("  "));
    }

    @Test
    @DisplayName("Should delete prior tokens, save new reset token, and send email on requestPasswordReset")
    void shouldRequestPasswordResetSuccessfully() {
        UserEntity user = new UserEntity();
        user.setId(1L);
        user.setUsername("john");
        user.setEmail("john@example.com");

        ForgotPasswordRequest request = new ForgotPasswordRequest("john@example.com");
        when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(user));

        Instant beforeCall = Instant.now();
        MessageResponse response = userService.requestPasswordReset(request);
        Instant afterCall = Instant.now();

        assertNotNull(response);
        assertEquals("Password reset email sent. Valid for 2 minutes.", response.message());

        ArgumentCaptor<PasswordResetTokenEntity> tokenCaptor = ArgumentCaptor.forClass(PasswordResetTokenEntity.class);
        InOrder inOrder = inOrder(tokenRepository, emailService);
        inOrder.verify(tokenRepository).deleteByUser(user);
        inOrder.verify(tokenRepository).save(tokenCaptor.capture());

        PasswordResetTokenEntity savedToken = tokenCaptor.getValue();
        assertNotNull(savedToken.getToken());
        assertFalse(savedToken.getToken().isBlank());
        assertSame(user, savedToken.getUser());
        assertFalse(savedToken.isUsed());
        assertFalse(savedToken.getExpiryTime().isBefore(beforeCall.plus(RESET_EXPIRATION_MINUTES, ChronoUnit.MINUTES)));
        assertFalse(savedToken.getExpiryTime().isAfter(afterCall.plus(RESET_EXPIRATION_MINUTES, ChronoUnit.MINUTES)));

        inOrder.verify(emailService).sendPasswordResetEmail(
                eq("john@example.com"),
                eq(savedToken.getToken()),
                eq(RESET_EXPIRATION_MINUTES)
        );
    }

    @Test
    @DisplayName("Should replace previous token when requesting duplicate password reset for same user")
    void shouldReplaceExistingTokenOnDuplicatePasswordResetRequest() {
        UserEntity user = new UserEntity();
        user.setId(2L);
        user.setUsername("jane");
        user.setEmail("jane@example.com");

        ForgotPasswordRequest request = new ForgotPasswordRequest("jane@example.com");
        when(userRepository.findByEmail("jane@example.com")).thenReturn(Optional.of(user));

        userService.requestPasswordReset(request);
        userService.requestPasswordReset(request);

        ArgumentCaptor<PasswordResetTokenEntity> tokenCaptor = ArgumentCaptor.forClass(PasswordResetTokenEntity.class);
        verify(tokenRepository, times(2)).deleteByUser(user);
        verify(tokenRepository, times(2)).save(tokenCaptor.capture());
        verify(emailService, times(2)).sendPasswordResetEmail(eq("jane@example.com"), anyString(), eq(RESET_EXPIRATION_MINUTES));

        String firstToken = tokenCaptor.getAllValues().get(0).getToken();
        String secondToken = tokenCaptor.getAllValues().get(1).getToken();
        assertNotEquals(firstToken, secondToken);
    }

    @Test
    @DisplayName("Should throw UserNotFoundException when requestPasswordReset email does not exist")
    void shouldThrowExceptionWhenRequestPasswordResetEmailNotFound() {
        ForgotPasswordRequest request = new ForgotPasswordRequest("missing@example.com");
        when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        UserNotFoundException ex = assertThrows(UserNotFoundException.class, () ->
                userService.requestPasswordReset(request)
        );

        assertEquals("User not found with email: missing@example.com", ex.getMessage());
        verify(tokenRepository, never()).deleteByUser(any());
        verify(tokenRepository, never()).save(any());
        verify(emailService, never()).sendPasswordResetEmail(anyString(), anyString(), anyLong());
    }

    @Test
    @DisplayName("Should update password and mark token as used on valid resetPassword")
    void shouldResetPasswordSuccessfully() {
        UserEntity user = new UserEntity();
        user.setUsername("john");
        user.setPassword("oldEncodedPassword");

        PasswordResetTokenEntity resetToken = new PasswordResetTokenEntity(
                "valid-reset-token",
                user,
                Instant.now().plus(2, ChronoUnit.MINUTES),
                false
        );

        ResetPasswordRequest request = new ResetPasswordRequest("valid-reset-token", "newSecurePass123");
        when(tokenRepository.findByToken("valid-reset-token")).thenReturn(Optional.of(resetToken));
        when(passwordEncoder.encode("newSecurePass123")).thenReturn("newEncodedPassword");

        MessageResponse response = userService.resetPassword(request);

        assertNotNull(response);
        assertEquals("Password has been reset successfully.", response.message());
        assertEquals("newEncodedPassword", user.getPassword());
        assertTrue(resetToken.isUsed());
        verify(userRepository).save(user);
        verify(tokenRepository).save(resetToken);
    }

    @Test
    @DisplayName("Should throw exception when resetPassword token is not found")
    void shouldThrowExceptionWhenResetTokenInvalid() {
        ResetPasswordRequest request = new ResetPasswordRequest("non-existent-token", "newPass123");
        when(tokenRepository.findByToken("non-existent-token")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class, () ->
                userService.resetPassword(request)
        );

        assertEquals("Invalid password reset token", ex.getMessage());
        verify(userRepository, never()).save(any());
        verify(tokenRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw exception on duplicate resetPassword attempt with already used token")
    void shouldThrowExceptionWhenResetTokenAlreadyUsed() {
        UserEntity user = new UserEntity();
        user.setUsername("john");
        PasswordResetTokenEntity usedToken = new PasswordResetTokenEntity(
                "used-reset-token",
                user,
                Instant.now().plus(2, ChronoUnit.MINUTES),
                true
        );

        ResetPasswordRequest request = new ResetPasswordRequest("used-reset-token", "newPass123");
        when(tokenRepository.findByToken("used-reset-token")).thenReturn(Optional.of(usedToken));

        RuntimeException ex = assertThrows(RuntimeException.class, () ->
                userService.resetPassword(request)
        );

        assertEquals("This reset token has already been used", ex.getMessage());
        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository, never()).save(any());
        verify(tokenRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw exception when resetPassword token is expired")
    void shouldThrowExceptionWhenResetTokenExpired() {
        UserEntity user = new UserEntity();
        user.setUsername("john");
        PasswordResetTokenEntity expiredToken = new PasswordResetTokenEntity(
                "expired-reset-token",
                user,
                Instant.now().minus(1, ChronoUnit.SECONDS),
                false
        );

        ResetPasswordRequest request = new ResetPasswordRequest("expired-reset-token", "newPass123");
        when(tokenRepository.findByToken("expired-reset-token")).thenReturn(Optional.of(expiredToken));

        RuntimeException ex = assertThrows(RuntimeException.class, () ->
                userService.resetPassword(request)
        );

        assertEquals("Reset token has expired. Please request a new one.", ex.getMessage());
        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository, never()).save(any());
        verify(tokenRepository, never()).save(any());
    }
}
