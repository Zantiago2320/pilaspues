package com.ingeweb.pilaspues.dto.task;

import com.ingeweb.pilaspues.entity.TaskPriority;
import com.ingeweb.pilaspues.entity.TaskStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record TaskRequest(
        @NotBlank(message = "El título es obligatorio")
        @Size(max = 200, message = "El título no puede superar 200 caracteres")
        String title,

        @Size(max = 500, message = "La descripción no puede superar 500 caracteres")
        String description,

        @NotNull(message = "El estado es obligatorio")
        TaskStatus status,

        @NotNull(message = "La prioridad es obligatoria")
        TaskPriority priority,

        LocalDate dueDate,

        @NotNull(message = "La categoría es obligatoria")
        @Positive(message = "La categoría no es válida")
        Long categoryId
) {
}
