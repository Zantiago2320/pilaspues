package com.ingeweb.pilaspues.dto.admin;

public record UserActivityStat(
        Long userId,
        String fullName,
        String email,
        Long taskCount,
        Long reminderCount
) {
}
