package com.ingeweb.pilaspues.repository;

import com.ingeweb.pilaspues.entity.Role;
import com.ingeweb.pilaspues.entity.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, Long> {
    Optional<Role> findByName(RoleName name);
}
