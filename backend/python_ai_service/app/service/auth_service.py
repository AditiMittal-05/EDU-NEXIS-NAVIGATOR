from typing import Optional

import httpx
from fastapi import HTTPException
from app.config import SPRING_AUTH_BASE_URL
from app.repository import (
    record_forgot_password_request,
    record_password_reset_success,
    record_user_login,
    record_user_logout,
    save_registered_user,
    sync_and_get_user_profile,
)
from app.schemas import (
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    LoginResponse,
    LogoutResponse,
    RegisterRequest,
    RegisterResponse,
    ResetPasswordRequest,
    ResetPasswordResponse,
    UserProfileResponse,
)


def _extract_spring_error(response: httpx.Response, default_message: str) -> str:
    """Extracts a human-readable error message from a Spring Boot JSON/text response."""
    try:
        err_body = response.json()
        validation_errors = err_body.get("validationErrors")
        if isinstance(validation_errors, dict) and validation_errors:
            return "; ".join(f"{k}: {v}" for k, v in validation_errors.items())
        return err_body.get("message") or err_body.get("error") or response.text or default_message
    except Exception:
        return response.text or default_message


async def proxy_register_and_store(payload: RegisterRequest) -> RegisterResponse:
    spring_register_url = f"{SPRING_AUTH_BASE_URL}/auth/register"

    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            response = await client.post(
                spring_register_url,
                json={
                    "username": payload.username,
                    "email": payload.email,
                    "password": payload.password,
                },
            )
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=503,
                detail=f"Spring Boot Auth Service unreachable: {str(exc)}",
            )

    if response.status_code not in (200, 201):
        try:
            err_body = response.json()
            err_msg = err_body.get("message") or err_body.get("error") or response.text
        except Exception:
            err_msg = response.text or "Registration failed in Spring Boot service."
        raise HTTPException(status_code=response.status_code, detail=err_msg)

    spring_data = response.json()

    # Store Spring Boot's output in MongoDB
    try:
        mongo_id = save_registered_user(spring_data)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"User created in Spring Boot, but failed to save in MongoDB: {str(exc)}",
        )

    return RegisterResponse(
        message=spring_data.get("message", "User registered successfully!"),
        username=spring_data.get("username", payload.username),
        email=spring_data.get("email", payload.email),
        mongo_id=mongo_id,
    )


async def proxy_login_and_log(payload: LoginRequest) -> LoginResponse:
    spring_login_url = f"{SPRING_AUTH_BASE_URL}/auth/login"

    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            response = await client.post(
                spring_login_url,
                json={
                    "username": payload.username,
                    "password": payload.password,
                },
            )
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=503,
                detail=f"Spring Boot Auth Service unreachable: {str(exc)}",
            )

    if response.status_code != 200:
        try:
            err_body = response.json()
            err_msg = err_body.get("message") or err_body.get("error") or response.text
        except Exception:
            err_msg = response.text or "Invalid username or password."
        raise HTTPException(status_code=response.status_code, detail=err_msg)

    spring_data = response.json()
    authenticated_user = spring_data.get("username", payload.username)

    try:
        record_user_login(authenticated_user)
    except Exception:
        pass  # Do not block user login if MongoDB audit logging hiccups

    return LoginResponse(
        token=spring_data["token"],
        type=spring_data.get("type", "Bearer"),
        username=authenticated_user,
    )

async def proxy_get_user_profile(authorization: str) -> UserProfileResponse:
    spring_profile_url = f"{SPRING_AUTH_BASE_URL}/user/profile"

    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            response = await client.get(
                spring_profile_url,
                headers={"Authorization": authorization},
            )
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=503,
                detail=f"Spring Boot UserService unreachable: {str(exc)}",
            )

    if response.status_code != 200:
        raise HTTPException(
            status_code=response.status_code,
            detail="Session expired or unauthorized. Please sign in again.",
        )

    spring_data = response.json()
    username = spring_data.get("username", "")
    email = spring_data.get("email", "")

    mongo_meta = {}
    try:
        mongo_meta = sync_and_get_user_profile(username, email)
    except Exception:
        pass

    return UserProfileResponse(
        username=username,
        email=email,
        registered_at=mongo_meta.get("registered_at"),
        last_login_at=mongo_meta.get("last_login_at"),
    )

async def proxy_logout_and_log(authorization :str, username: Optional[str] = None) -> LogoutResponse:
    spring_logout_URL = f"{SPRING_AUTH_BASE_URL}/auth/logout"

    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            response = await client.post(
                spring_logout_URL,
                headers={"Authorization": authorization},
            )
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=503,
                detail=f"Spring Boot Auth Service unreachable: {str(exc)}",
            )

    if response.status_code not in (200, 204):
        try:
            err_body = response.json()
            err_msg = err_body.get("message") or err_body.get("error") or response.text
        except Exception:
            err_msg = response.text or "Logout failed in Spring Boot service."
        raise HTTPException(status_code=response.status_code, detail=err_msg)

    try:
        data = response.json()
        message = data.get("message", "Logged out successfully")
    except Exception:
        message = "Logged out successfully"

    try:
        if username:
            record_user_logout(username)
    except Exception:
        pass  # Do not block logout response if MongoDB audit logging hiccups

    return LogoutResponse(message=message, username=username)


async def proxy_forgot_password(payload: ForgotPasswordRequest) -> ForgotPasswordResponse:
    spring_forgot_url = f"{SPRING_AUTH_BASE_URL}/auth/forgot-password"
    clean_email = payload.email.strip()

    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            response = await client.post(
                spring_forgot_url,
                json={"email": clean_email},
            )
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=503,
                detail=f"Spring Boot Auth Service unreachable: {str(exc)}",
            )

    if response.status_code != 200:
        err_msg = _extract_spring_error(response, "Unable to process password reset request.")
        raise HTTPException(status_code=response.status_code, detail=err_msg)

    spring_data = response.json()
    spring_message = spring_data.get("message", "Password reset email sent.")

    try:
        mongo_id = record_forgot_password_request(clean_email, spring_message)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Reset email sent by Spring Boot, but failed to log in MongoDB: {str(exc)}",
        )

    return ForgotPasswordResponse(
        message=spring_message,
        email=clean_email,
        mongo_id=mongo_id,
    )


async def proxy_reset_password(payload: ResetPasswordRequest) -> ResetPasswordResponse:
    spring_reset_url = f"{SPRING_AUTH_BASE_URL}/auth/reset-password"
    clean_token = payload.token.strip()

    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            response = await client.post(
                spring_reset_url,
                json={
                    "token": clean_token,
                    "newPassword": payload.newPassword,
                },
            )
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=503,
                detail=f"Spring Boot Auth Service unreachable: {str(exc)}",
            )

    if response.status_code != 200:
        err_msg = _extract_spring_error(response, "Password reset failed in Spring Boot service.")
        if response.status_code == 500 and err_msg == "An unexpected internal error occurred":
            err_msg = "Invalid, expired, or already-used reset token. Please request a new one."
        raise HTTPException(status_code=response.status_code, detail=err_msg)

    spring_data = response.json()
    spring_message = spring_data.get("message", "Password has been reset successfully.")

    try:
        mongo_id = record_password_reset_success(clean_token, spring_message)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Password updated in Spring Boot, but failed to log in MongoDB: {str(exc)}",
        )

    return ResetPasswordResponse(
        message=spring_message,
        mongo_id=mongo_id,
    )