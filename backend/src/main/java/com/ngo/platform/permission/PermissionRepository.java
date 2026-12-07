package com.ngo.platform.permission;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PermissionRepository extends JpaRepository<Permission, Long> {

    Optional<Permission> findByCode(String code);

    List<Permission> findAllByCodeIn(Set<String> codes);

    boolean existsByCode(String code);

    List<Permission> findAllByOrderByModuleAscCodeAsc();
}
