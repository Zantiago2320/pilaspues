package com.ingeweb.pilaspues.dto.reminder;

import com.ingeweb.pilaspues.entity.Recurrence;

import java.time.LocalDateTime;

public record ReminderResponse(
        Long id,
        String title,
        String description,
        LocalDateTime remindAt,
        boolean active,
        Recurrence recurrence,
        Long categoryId,
        String categoryName,
        String categoryColor,
        Long taskId,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
