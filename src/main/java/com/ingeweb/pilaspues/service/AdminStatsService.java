package com.ingeweb.pilaspues.service;

import com.ingeweb.pilaspues.dto.admin.AdminStatsResponse;
import com.ingeweb.pilaspues.entity.TaskStatus;
import com.ingeweb.pilaspues.repository.ReminderRepository;
import com.ingeweb.pilaspues.repository.TaskRepository;
import com.ingeweb.pilaspues.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminStatsService {

    private final TaskRepository taskRepository;
    private final ReminderRepository reminderRepository;
    private final UserRepository userRepository;
    private final TaskService taskService;

    public AdminStatsService(
            TaskRepository taskRepository,
            ReminderRepository reminderRepository,
            UserRepository userRepository,
            TaskService taskService
    ) {
        this.taskRepository = taskRepository;
        this.reminderRepository = reminderRepository;
        this.userRepository = userRepository;
        this.taskService = taskService;
    }

    @Transactional
    public AdminStatsResponse getStats() {
        taskService.closeExpiredTasks();
        return new AdminStatsResponse(
                taskRepository.countTasksByStatus(),
                reminderRepository.countActiveRemindersByCategory(),
                taskRepository.countTasksByPriority(),
                userRepository.findUserActivityStats(),
                taskRepository.countOverdueTasks(TaskStatus.COMPLETADO)
        );
    }
}
