package com.ingeweb.pilaspues.repository;

import com.ingeweb.pilaspues.dto.admin.CategoryReminderStat;
import com.ingeweb.pilaspues.entity.Reminder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReminderRepository extends JpaRepository<Reminder, Long> {

    @Query("""
            select new com.ingeweb.pilaspues.dto.admin.CategoryReminderStat(
                category.id, category.name, category.color, count(reminder.id)
            )
            from Category category
            left join Reminder reminder on reminder.category = category and reminder.active = true
            group by category.id, category.name, category.color
            order by category.id
            """)
    List<CategoryReminderStat> countActiveRemindersByCategory();

    @Query("""
            select reminder from Reminder reminder
            where reminder.user.id = :userId
              and (:categoryId is null or reminder.category.id = :categoryId)
              and (:active is null or reminder.active = :active)
              and (:fromDate is null or reminder.remindAt >= :fromDate)
              and (:toDate is null or reminder.remindAt <= :toDate)
            order by reminder.remindAt asc
            """)
    List<Reminder> findForUser(
            @Param("userId") Long userId,
            @Param("categoryId") Long categoryId,
            @Param("active") Boolean active,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate
    );

    Optional<Reminder> findByIdAndUser_Id(Long id, Long userId);

    boolean existsByCategory_Id(Long categoryId);
}
