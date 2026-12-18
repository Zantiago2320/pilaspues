package com.ingeweb.pilaspues.dto.auth;

public record RegisterResponse(
        String fullName,
        String email,
        String role
) {
}
