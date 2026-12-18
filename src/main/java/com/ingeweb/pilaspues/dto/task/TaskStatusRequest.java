package com.ingeweb.pilaspues.dto.task;

import com.ingeweb.pilaspues.entity.TaskStatus;
import jakarta.validation.constraints.NotNull;

public record TaskStatusRequest(
        @NotNull(message = "El estado es obligatorio")
        TaskStatus status
) {
}
