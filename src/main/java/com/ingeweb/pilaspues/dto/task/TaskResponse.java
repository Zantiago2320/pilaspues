package com.ingeweb.pilaspues.dto.task;

import com.ingeweb.pilaspues.entity.TaskPriority;
import com.ingeweb.pilaspues.entity.TaskClosureReason;
import com.ingeweb.pilaspues.entity.TaskStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record TaskResponse(
        Long id,
        String title,
        String description,
        TaskStatus status,
        TaskPriority priority,
        LocalDate dueDate,
        LocalDateTime completedAt,
        TaskClosureReason closureReason,
        Long categoryId,
        String categoryName,
        String categoryColor,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
