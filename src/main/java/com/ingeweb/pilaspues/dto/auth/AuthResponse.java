package com.ingeweb.pilaspues.dto.auth;

public record AuthResponse(
        String token,
        String fullName,
        String email,
        String role
) {
}
