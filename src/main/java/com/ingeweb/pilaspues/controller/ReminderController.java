package com.ingeweb.pilaspues.controller;

import com.ingeweb.pilaspues.dto.reminder.ReminderRequest;
import com.ingeweb.pilaspues.dto.reminder.ReminderResponse;
import com.ingeweb.pilaspues.entity.User;
import com.ingeweb.pilaspues.service.ReminderService;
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

import java.time.LocalDateTime;
import java.util.List;

@Validated
@RestController
@RequestMapping("/api/reminders")
public class ReminderController {

    private final ReminderService reminderService;

    public ReminderController(ReminderService reminderService) {
        this.reminderService = reminderService;
    }

    @GetMapping
    public List<ReminderResponse> findAll(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) @Positive Long categoryId,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to
    ) {
        return reminderService.findAll(user.getId(), categoryId, active, from, to);
    }

    @GetMapping("/{id}")
    public ReminderResponse findById(
            @AuthenticationPrincipal User user,
            @PathVariable @Positive Long id
    ) {
        return reminderService.findById(user.getId(), id);
    }

    @PostMapping
    public ResponseEntity<ReminderResponse> create(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ReminderRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reminderService.create(user.getId(), user, request));
    }

    @PutMapping("/{id}")
    public ReminderResponse update(
            @AuthenticationPrincipal User user,
            @PathVariable @Positive Long id,
            @Valid @RequestBody ReminderRequest request
    ) {
        return reminderService.update(user.getId(), id, request);
    }

    @PatchMapping("/{id}/pause")
    public ReminderResponse pause(
            @AuthenticationPrincipal User user,
            @PathVariable @Positive Long id
    ) {
        return reminderService.pause(user.getId(), id);
    }

    @PatchMapping("/{id}/resume")
    public ReminderResponse resume(
            @AuthenticationPrincipal User user,
            @PathVariable @Positive Long id
    ) {
        return reminderService.resume(user.getId(), id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal User user,
            @PathVariable @Positive Long id
    ) {
        reminderService.delete(user.getId(), id);
        return ResponseEntity.noContent().build();
    }
}
