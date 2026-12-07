package com.ngo.platform.news;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NewsCategoryRepository extends JpaRepository<NewsCategory, Long> {
    boolean existsBySlug(String slug);
    Optional<NewsCategory> findBySlug(String slug);
}
