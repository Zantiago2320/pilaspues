package com.ingeweb.pilaspues.dto.admin;

import java.util.List;

public record AdminStatsResponse(
        List<TaskStatusStat> tasksByStatus,
        List<CategoryReminderStat> activeRemindersByCategory,
        List<TaskPriorityStat> tasksByPriority,
        List<UserActivityStat> activityByUser,
        Long overdueTasks
) {
}
