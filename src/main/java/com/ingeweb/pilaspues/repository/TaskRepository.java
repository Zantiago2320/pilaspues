package com.ingeweb.pilaspues.repository;

import com.ingeweb.pilaspues.dto.admin.TaskPriorityStat;
import com.ingeweb.pilaspues.dto.admin.TaskStatusStat;
import com.ingeweb.pilaspues.entity.Task;
import com.ingeweb.pilaspues.entity.TaskPriority;
import com.ingeweb.pilaspues.entity.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, Long> {

    @Query("""
            select new com.ingeweb.pilaspues.dto.admin.TaskStatusStat(task.status, count(task))
            from Task task
            group by task.status
            order by task.status
            """)
    List<TaskStatusStat> countTasksByStatus();

    @Query("""
            select new com.ingeweb.pilaspues.dto.admin.TaskPriorityStat(task.priority, count(task))
            from Task task
            group by task.priority
            order by task.priority
            """)
    List<TaskPriorityStat> countTasksByPriority();

    @Query("""
            select count(task)
            from Task task
            where task.dueDate < CURRENT_DATE
              and task.status <> :completedStatus
            """)
    Long countOverdueTasks(@Param("completedStatus") TaskStatus completedStatus);

    @Query("""
            select task from Task task
            where task.user.id = :userId
              and (:categoryId is null or task.category.id = :categoryId)
              and (:status is null or task.status = :status)
              and (:fromDate is null or task.dueDate >= :fromDate)
              and (:toDate is null or task.dueDate <= :toDate)
            order by task.createdAt desc
            """)
    List<Task> findForUser(
            @Param("userId") Long userId,
            @Param("categoryId") Long categoryId,
            @Param("status") TaskStatus status,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate
    );

    Optional<Task> findByIdAndUser_Id(Long id, Long userId);

    boolean existsByCategory_Id(Long categoryId);

    List<Task> findAllByStatusNotAndDueDateBefore(TaskStatus status, LocalDate dueDate);
}
