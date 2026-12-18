package com.ingeweb.pilaspues.service;

import com.ingeweb.pilaspues.dto.task.TaskRequest;
import com.ingeweb.pilaspues.dto.task.TaskResponse;
import com.ingeweb.pilaspues.dto.task.TaskStatusRequest;
import com.ingeweb.pilaspues.entity.Category;
import com.ingeweb.pilaspues.entity.Task;
import com.ingeweb.pilaspues.entity.TaskStatus;
import com.ingeweb.pilaspues.entity.User;
import com.ingeweb.pilaspues.exception.ResourceNotFoundException;
import com.ingeweb.pilaspues.repository.CategoryRepository;
import com.ingeweb.pilaspues.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final CategoryRepository categoryRepository;

    public TaskService(TaskRepository taskRepository, CategoryRepository categoryRepository) {
        this.taskRepository = taskRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional
    public List<TaskResponse> findAll(
            Long userId,
            Long categoryId,
            TaskStatus status,
            LocalDate from,
            LocalDate to
    ) {
        closeExpiredTasksAt(LocalDate.now());
        validateDateRange(from, to);
        return taskRepository.findForUser(userId, categoryId, status, from, to).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public TaskResponse findById(Long userId, Long id) {
        closeExpiredTasksAt(LocalDate.now());
        return toResponse(findOwnedTask(userId, id));
    }

    @Transactional
    public TaskResponse create(Long userId, User user, TaskRequest request) {
        Category category = findCategory(request.categoryId(), userId);
        Task task = new Task(
                request.title().trim(),
                request.description(),
                request.status(),
                request.priority(),
                request.dueDate(),
                category,
                user
        );
        closeIfPastDue(task);
        return toResponse(taskRepository.save(task));
    }

    @Transactional
    public TaskResponse update(Long userId, Long id, TaskRequest request) {
        Task task = findOwnedTask(userId, id);
        Category category = findCategory(request.categoryId(), userId);
        task.update(
                request.title().trim(),
                request.description(),
                request.status(),
                request.priority(),
                request.dueDate(),
                category
        );
        closeIfPastDue(task);
        return toResponse(task);
    }

    @Transactional
    public TaskResponse updateStatus(Long userId, Long id, TaskStatusRequest request) {
        Task task = findOwnedTask(userId, id);
        task.updateStatus(request.status());
        closeIfPastDue(task);
        return toResponse(task);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        taskRepository.delete(findOwnedTask(userId, id));
    }

    @Transactional
    public void closeExpiredTasks() {
        closeExpiredTasksAt(LocalDate.now());
    }

    private void closeExpiredTasksAt(LocalDate today) {
        LocalDateTime closedAt = LocalDateTime.now();
        taskRepository.findAllByStatusNotAndDueDateBefore(TaskStatus.COMPLETADO, today)
                .forEach(task -> task.closeForExpiration(closedAt));
    }

    private void closeIfPastDue(Task task) {
        if (task.getDueDate() != null && task.getDueDate().isBefore(LocalDate.now())) {
            task.closeForExpiration(LocalDateTime.now());
        }
    }

    private Task findOwnedTask(Long userId, Long id) {
        return taskRepository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró la tarea solicitada"));
    }

    private Category findCategory(Long categoryId, Long userId) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException("La categoría indicada no existe"));
        if (!category.isBuiltIn() && (category.getOwner() == null || !category.getOwner().getId().equals(userId))) {
            throw new IllegalArgumentException("La categoría indicada no está disponible para este usuario");
        }
        return category;
    }

    private void validateDateRange(LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new IllegalArgumentException("La fecha inicial no puede ser posterior a la fecha final");
        }
    }

    private TaskResponse toResponse(Task task) {
        Category category = task.getCategory();
        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                task.getCompletedAt(),
                task.getClosureReason(),
                category.getId(),
                category.getName(),
                category.getColor(),
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }
}
