package com.ingeweb.pilaspues.repository;

import com.ingeweb.pilaspues.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    @Query("""
            select category from Category category
            where category.builtIn = true or category.owner.id = :userId
            order by category.builtIn desc, category.id asc
            """)
    List<Category> findVisibleForUser(@Param("userId") Long userId);

    Optional<Category> findByIdAndOwner_Id(Long id, Long ownerId);

    boolean existsByOwner_IdAndNameIgnoreCase(Long ownerId, String name);

    long countByOwner_Id(Long ownerId);
}
