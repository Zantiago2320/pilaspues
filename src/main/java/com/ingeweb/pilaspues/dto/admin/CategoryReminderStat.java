package com.ingeweb.pilaspues.dto.admin;

public record CategoryReminderStat(
        Long categoryId,
        String categoryName,
        String color,
        Long activeReminderCount
) {
}
