package com.ingeweb.pilaspues.service;

import com.ingeweb.pilaspues.dto.category.CategoryResponse;
import com.ingeweb.pilaspues.dto.category.CategoryRequest;
import com.ingeweb.pilaspues.entity.Category;
import com.ingeweb.pilaspues.entity.User;
import com.ingeweb.pilaspues.exception.ResourceConflictException;
import com.ingeweb.pilaspues.exception.ResourceNotFoundException;
import com.ingeweb.pilaspues.repository.CategoryRepository;
import com.ingeweb.pilaspues.repository.ReminderRepository;
import com.ingeweb.pilaspues.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final TaskRepository taskRepository;
    private final ReminderRepository reminderRepository;

    public CategoryService(
            CategoryRepository categoryRepository,
            TaskRepository taskRepository,
            ReminderRepository reminderRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.taskRepository = taskRepository;
        this.reminderRepository = reminderRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> findAll(Long userId) {
        return categoryRepository.findVisibleForUser(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CategoryResponse create(Long userId, User user, CategoryRequest request) {
        List<Category> visible = categoryRepository.findVisibleForUser(userId);
        if (visible.stream().anyMatch(category -> category.getName().equalsIgnoreCase(request.name()))) {
            throw new IllegalArgumentException("Ya existe una categoría con ese nombre");
        }
        if (categoryRepository.countByOwner_Id(userId) >= 15) {
            throw new IllegalArgumentException("No puedes crear más de 15 categorías propias");
        }
        return toResponse(categoryRepository.save(new Category(request.name(), request.color().toUpperCase(), user)));
    }

    @Transactional
    public void delete(Long userId, Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró la categoría solicitada"));
        if (category.isBuiltIn()) {
            throw new ResourceConflictException("No se puede eliminar una categoría base");
        }
        if (category.getOwner() == null || !category.getOwner().getId().equals(userId)) {
            throw new ResourceNotFoundException("No se encontró la categoría solicitada");
        }
        if (taskRepository.existsByCategory_Id(id) || reminderRepository.existsByCategory_Id(id)) {
            throw new ResourceConflictException("No se puede eliminar: la categoría tiene tareas o recordatorios");
        }
        categoryRepository.delete(category);
    }

    private CategoryResponse toResponse(Category category) {
        return new CategoryResponse(category.getId(), category.getName(), category.getColor(), category.isBuiltIn());
    }
}
