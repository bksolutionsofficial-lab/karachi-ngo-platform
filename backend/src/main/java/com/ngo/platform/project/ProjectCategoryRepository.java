package com.ngo.platform.project;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectCategoryRepository extends JpaRepository<ProjectCategory, Long> {
    boolean existsBySlug(String slug);
}
