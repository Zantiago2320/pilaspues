package com.ingeweb.pilaspues.repository;

import com.ingeweb.pilaspues.dto.admin.UserActivityStat;
import com.ingeweb.pilaspues.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Query("""
            select new com.ingeweb.pilaspues.dto.admin.UserActivityStat(
                user.id,
                user.fullName,
                user.email,
                (select count(task) from Task task where task.user = user),
                (select count(reminder) from Reminder reminder where reminder.user = user)
            )
            from User user
            order by user.id
            """)
    List<UserActivityStat> findUserActivityStats();
}
