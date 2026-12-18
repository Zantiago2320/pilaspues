package com.ingeweb.pilaspues.service;

import com.ingeweb.pilaspues.dto.reminder.ReminderRequest;
import com.ingeweb.pilaspues.dto.reminder.ReminderResponse;
import com.ingeweb.pilaspues.entity.Category;
import com.ingeweb.pilaspues.entity.Recurrence;
import com.ingeweb.pilaspues.entity.Reminder;
import com.ingeweb.pilaspues.entity.Task;
import com.ingeweb.pilaspues.entity.User;
import com.ingeweb.pilaspues.exception.ResourceNotFoundException;
import com.ingeweb.pilaspues.repository.CategoryRepository;
import com.ingeweb.pilaspues.repository.ReminderRepository;
import com.ingeweb.pilaspues.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ReminderService {

    private final ReminderRepository reminderRepository;
    private final CategoryRepository categoryRepository;
    private final TaskRepository taskRepository;

    public ReminderService(
            ReminderRepository reminderRepository,
            CategoryRepository categoryRepository,
            TaskRepository taskRepository
    ) {
        this.reminderRepository = reminderRepository;
        this.categoryRepository = categoryRepository;
        this.taskRepository = taskRepository;
    }

    @Transactional(readOnly = true)
    public List<ReminderResponse> findAll(
            Long userId,
            Long categoryId,
            Boolean active,
            LocalDateTime from,
            LocalDateTime to
    ) {
        validateDateRange(from, to);
        return reminderRepository.findForUser(userId, categoryId, active, from, to).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReminderResponse findById(Long userId, Long id) {
        return toResponse(findOwnedReminder(userId, id));
    }

    @Transactional
    public ReminderResponse create(Long userId, User user, ReminderRequest request) {
        Category category = findCategory(request.categoryId(), userId);
        Task task = findOwnedTaskIfProvided(userId, request.taskId());
        Recurrence recurrence = request.recurrence() == null ? Recurrence.NINGUNA : request.recurrence();
        Reminder reminder = new Reminder(
                request.title().trim(),
                request.description(),
                request.remindAt(),
                recurrence,
                category,
                user,
                task
        );
        return toResponse(reminderRepository.save(reminder));
    }

    @Transactional
    public ReminderResponse update(Long userId, Long id, ReminderRequest request) {
        Reminder reminder = findOwnedReminder(userId, id);
        Category category = findCategory(request.categoryId(), userId);
        Task task = findOwnedTaskIfProvided(userId, request.taskId());
        Recurrence recurrence = request.recurrence() == null ? Recurrence.NINGUNA : request.recurrence();
        reminder.update(
                request.title().trim(),
                request.description(),
                request.remindAt(),
                recurrence,
                category,
                task
        );
        return toResponse(reminder);
    }

    @Transactional
    public ReminderResponse pause(Long userId, Long id) {
        Reminder reminder = findOwnedReminder(userId, id);
        reminder.pause();
        return toResponse(reminder);
    }

    @Transactional
    public ReminderResponse resume(Long userId, Long id) {
        Reminder reminder = findOwnedReminder(userId, id);
        reminder.resume();
        return toResponse(reminder);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        reminderRepository.delete(findOwnedReminder(userId, id));
    }

    private Reminder findOwnedReminder(Long userId, Long id) {
        return reminderRepository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el recordatorio solicitado"));
    }

    private Category findCategory(Long categoryId, Long userId) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException("La categoría indicada no existe"));
        if (!category.isBuiltIn() && (category.getOwner() == null || !category.getOwner().getId().equals(userId))) {
            throw new IllegalArgumentException("La categoría indicada no está disponible para este usuario");
        }
        return category;
    }

    private Task findOwnedTaskIfProvided(Long userId, Long taskId) {
        if (taskId == null) {
            return null;
        }
        return taskRepository.findByIdAndUser_Id(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró la tarea relacionada"));
    }

    private void validateDateRange(LocalDateTime from, LocalDateTime to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new IllegalArgumentException("La fecha inicial no puede ser posterior a la fecha final");
        }
    }

    private ReminderResponse toResponse(Reminder reminder) {
        Category category = reminder.getCategory();
        Task task = reminder.getTask();
        return new ReminderResponse(
                reminder.getId(),
                reminder.getTitle(),
                reminder.getDescription(),
                reminder.getRemindAt(),
                reminder.isActive(),
                reminder.getRecurrence(),
                category.getId(),
                category.getName(),
                category.getColor(),
                task == null ? null : task.getId(),
                reminder.getCreatedAt(),
                reminder.getUpdatedAt()
        );
    }
}
