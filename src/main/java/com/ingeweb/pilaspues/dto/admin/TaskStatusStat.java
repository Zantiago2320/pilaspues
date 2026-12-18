package com.ingeweb.pilaspues.dto.admin;

import com.ingeweb.pilaspues.entity.TaskStatus;

public record TaskStatusStat(
        TaskStatus status,
        Long taskCount
) {
}
