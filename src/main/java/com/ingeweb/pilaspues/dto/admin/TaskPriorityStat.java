package com.ingeweb.pilaspues.dto.admin;

import com.ingeweb.pilaspues.entity.TaskPriority;

public record TaskPriorityStat(
        TaskPriority priority,
        Long taskCount
) {
}
