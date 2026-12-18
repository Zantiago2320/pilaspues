package com.ingeweb.pilaspues.controller;

import com.ingeweb.pilaspues.dto.task.TaskRequest;
import com.ingeweb.pilaspues.dto.task.TaskResponse;
import com.ingeweb.pilaspues.dto.task.TaskStatusRequest;
import com.ingeweb.pilaspues.entity.TaskStatus;
import com.ingeweb.pilaspues.entity.User;
import com.ingeweb.pilaspues.service.TaskService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@Validated
@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public List<TaskResponse> findAll(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) @Positive Long categoryId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return taskService.findAll(user.getId(), categoryId, status, from, to);
    }

    @GetMapping("/{id}")
    public TaskResponse findById(
            @AuthenticationPrincipal User user,
            @PathVariable @Positive Long id
    ) {
        return taskService.findById(user.getId(), id);
    }

    @PostMapping
    public ResponseEntity<TaskResponse> create(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody TaskRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.create(user.getId(), user, request));
    }

    @PutMapping("/{id}")
    public TaskResponse update(
            @AuthenticationPrincipal User user,
            @PathVariable @Positive Long id,
            @Valid @RequestBody TaskRequest request
    ) {
        return taskService.update(user.getId(), id, request);
    }

    @PatchMapping("/{id}/status")
    public TaskResponse updateStatus(
            @AuthenticationPrincipal User user,
            @PathVariable @Positive Long id,
            @Valid @RequestBody TaskStatusRequest request
    ) {
        return taskService.updateStatus(user.getId(), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal User user,
            @PathVariable @Positive Long id
    ) {
        taskService.delete(user.getId(), id);
        return ResponseEntity.noContent().build();
    }
}
