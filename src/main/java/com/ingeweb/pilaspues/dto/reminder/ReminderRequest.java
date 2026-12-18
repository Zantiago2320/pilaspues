package com.ingeweb.pilaspues.dto.reminder;

import com.ingeweb.pilaspues.entity.Recurrence;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record ReminderRequest(
        @NotBlank(message = "El título es obligatorio")
        @Size(max = 200, message = "El título no puede superar 200 caracteres")
        String title,

        @Size(max = 500, message = "La descripción no puede superar 500 caracteres")
        String description,

        @NotNull(message = "La fecha y hora del recordatorio son obligatorias")
        LocalDateTime remindAt,

        Recurrence recurrence,

        @NotNull(message = "La categoría es obligatoria")
        @Positive(message = "La categoría no es válida")
        Long categoryId,

        @Positive(message = "La tarea relacionada no es válida")
        Long taskId
) {
}
