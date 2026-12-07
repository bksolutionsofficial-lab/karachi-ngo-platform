package com.ngo.platform.news;

import com.ngo.platform.common.enums.PublishStatus;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NewsArticleRepository extends JpaRepository<NewsArticle, Long>,
        JpaSpecificationExecutor<NewsArticle> {

    Optional<NewsArticle> findBySlugAndDeletedAtIsNull(String slug);
    Optional<NewsArticle> findByIdAndDeletedAtIsNull(Long id);
    boolean existsBySlugAndDeletedAtIsNull(String slug);
    long countByDeletedAtIsNull();
    long countByStatusAndDeletedAtIsNull(PublishStatus status);

    @Modifying
    @Query("update NewsArticle a set a.viewCount = a.viewCount + 1 where a.id = :id")
    void incrementViewCount(@Param("id") Long id);
}
