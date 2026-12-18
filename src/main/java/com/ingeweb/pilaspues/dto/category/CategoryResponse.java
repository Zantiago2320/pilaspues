package com.ingeweb.pilaspues.dto.category;

public record CategoryResponse(
        Long id,
        String name,
        String color,
        boolean builtIn
) {
}
