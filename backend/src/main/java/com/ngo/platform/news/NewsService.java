package com.ngo.platform.news;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.ContentMapper;
import com.ngo.platform.common.ContentQuery;
import com.ngo.platform.common.HtmlSanitizer;
import com.ngo.platform.common.SlugUtil;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.common.enums.PublishStatus;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.news.dto.NewsArticleRequest;
import com.ngo.platform.news.dto.NewsArticleResponse;
import com.ngo.platform.news.dto.NewsCategoryResponse;
import com.ngo.platform.security.UserPrincipal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NewsService {

    private final NewsArticleRepository articleRepository;
    private final NewsCategoryRepository categoryRepository;
    private final HtmlSanitizer htmlSanitizer;
    private final ContentMapper contentMapper;
    private final AuditService auditService;

    public NewsService(NewsArticleRepository articleRepository, NewsCategoryRepository categoryRepository,
                       HtmlSanitizer htmlSanitizer, ContentMapper contentMapper, AuditService auditService) {
        this.articleRepository = articleRepository;
        this.categoryRepository = categoryRepository;
        this.htmlSanitizer = htmlSanitizer;
        this.contentMapper = contentMapper;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<NewsArticleResponse> search(ContentQuery query) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<NewsArticle>where((root, q, cb) -> cb.isNull(root.get("deletedAt")));
        if (query.q() != null && !query.q().isBlank()) {
            String like = "%" + query.q().toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("title")), like),
                    cb.like(cb.lower(root.get("excerpt")), like),
                    cb.like(cb.lower(root.get("tags")), like)));
        }
        if (query.status() != null && !query.status().isBlank()) {
            PublishStatus status = PublishStatus.valueOf(query.status().toUpperCase());
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        if (query.categoryOrType() != null && !query.categoryOrType().isBlank()) {
            try {
                Long categoryId = Long.valueOf(query.categoryOrType());
                spec = spec.and((root, q, cb) -> cb.equal(root.get("categoryId"), categoryId));
            } catch (NumberFormatException ignored) {
                // ignore unknown filter values
            }
        }
        Map<Long, String> categories = categoryNames();
        return PageResponse.of(articleRepository.findAll(spec, query.pageable()),
                article -> toResponse(article, categories));
    }

    @Transactional(readOnly = true)
    public NewsArticleResponse get(Long id) {
        return toResponse(require(id), categoryNames());
    }

    @Transactional
    public NewsArticleResponse create(NewsArticleRequest request, UserPrincipal actor) {
        NewsArticle article = new NewsArticle(SlugUtil.unique(SlugUtil.slugify(request.title()),
                articleRepository::existsBySlugAndDeletedAtIsNull), request.title().trim());
        apply(article, request, actor);
        article.setCreatedBy(actor.userId());
        articleRepository.save(article);
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.NEWS, "NewsArticle", article.getId(),
                "Created article " + article.getSlug(), null);
        return toResponse(article, categoryNames());
    }

    @Transactional
    public NewsArticleResponse update(Long id, NewsArticleRequest request, UserPrincipal actor) {
        NewsArticle article = require(id);
        article.setTitle(request.title().trim());
        apply(article, request, actor);
        articleRepository.save(article);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.NEWS, "NewsArticle", id,
                "Updated article " + article.getSlug(), null);
        return toResponse(article, categoryNames());
    }

    @Transactional
    public NewsArticleResponse publish(Long id, boolean publish, UserPrincipal actor) {
        NewsArticle article = require(id);
        // Support "schedule" semantics: publishing with a future scheduled time leaves it as DRAFT
        // and the scheduler takes over.
        if (publish && article.getScheduledPublishAt() != null
                && article.getScheduledPublishAt().isAfter(Instant.now())) {
            article.setStatus(PublishStatus.DRAFT);
        } else {
            article.setStatus(publish ? PublishStatus.PUBLISHED : PublishStatus.DRAFT);
            article.setPublishedAt(publish ? Instant.now() : null);
        }
        article.setUpdatedBy(actor.userId());
        articleRepository.save(article);
        auditService.record(publish ? AuditAction.CONTENT_PUBLISHED : AuditAction.CONTENT_UNPUBLISHED,
                AuditModule.NEWS, "NewsArticle", id,
                (publish ? "Published " : "Unpublished ") + article.getSlug(), null);
        return toResponse(article, categoryNames());
    }

    @Transactional
    public void delete(Long id, UserPrincipal actor) {
        NewsArticle article = require(id);
        article.setDeletedAt(Instant.now());
        article.setStatus(PublishStatus.ARCHIVED);
        articleRepository.save(article);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.NEWS, "NewsArticle", id,
                "Deleted article " + article.getSlug(), null);
    }

    @Transactional(readOnly = true)
    public List<NewsArticleResponse> publicList(Long categoryId, String tag) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<NewsArticle>where((root, q, cb) -> cb.and(
                        cb.isNull(root.get("deletedAt")),
                        cb.equal(root.get("status"), PublishStatus.PUBLISHED)));
        if (categoryId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("categoryId"), categoryId));
        }
        if (tag != null && !tag.isBlank()) {
            String like = "%" + tag.trim().toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.like(cb.lower(root.get("tags")), like));
        }
        Map<Long, String> categories = categoryNames();
        return articleRepository.findAll(spec, org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.DESC, "publishedAt")).stream()
                .map(article -> toResponse(article, categories))
                .toList();
    }

    @Transactional
    public NewsArticleResponse publicDetail(String slug) {
        NewsArticle article = articleRepository.findBySlugAndDeletedAtIsNull(slug)
                .filter(NewsArticle::isPubliclyVisible)
                .orElseThrow(() -> new ResourceNotFoundException("Article", slug));
        articleRepository.incrementViewCount(article.getId());
        return toResponse(article, categoryNames());
    }

    @Transactional(readOnly = true)
    public List<NewsCategoryResponse> categories() {
        return categoryRepository.findAll().stream().map(NewsCategoryResponse::from).toList();
    }

    @Transactional
    public NewsCategoryResponse createCategory(String name) {
        String slug = SlugUtil.unique(SlugUtil.slugify(name), categoryRepository::existsBySlug);
        return NewsCategoryResponse.from(categoryRepository.save(NewsCategory.of(slug, name.trim())));
    }

    @Transactional
    public void deleteCategory(Long id, UserPrincipal actor) {
        NewsCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", id));
        categoryRepository.delete(category);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.NEWS, "NewsCategory", id,
                "Deleted news category " + category.getName(), null);
    }

    @Transactional(readOnly = true)
    public long countPublished() {
        return articleRepository.countByStatusAndDeletedAtIsNull(PublishStatus.PUBLISHED);
    }

    private void apply(NewsArticle article, NewsArticleRequest request, UserPrincipal actor) {
        article.setCategoryId(request.categoryId());
        article.setExcerpt(trim(request.excerpt()));
        article.setContentHtml(htmlSanitizer.sanitize(request.contentHtml()));
        article.setCoverImageId(request.coverImageId());
        article.setAuthorName(trim(request.authorName()));
        article.setAuthorUserId(actor.userId());
        article.setFeatured(request.featured());
        article.setTags(trim(request.tags()));
        article.setSeoTitle(trim(request.seoTitle()));
        article.setSeoDescription(trim(request.seoDescription()));
        article.setScheduledPublishAt(request.scheduledPublishAt());
        article.setUpdatedBy(actor.userId());
    }

    private NewsArticleResponse toResponse(NewsArticle article, Map<Long, String> categories) {
        return NewsArticleResponse.from(article, contentMapper.mediaUrl(article.getCoverImageId()),
                article.getCategoryId() == null ? null : categories.get(article.getCategoryId()));
    }

    private Map<Long, String> categoryNames() {
        return categoryRepository.findAll().stream()
                .collect(Collectors.toMap(NewsCategory::getId, NewsCategory::getName, (a, b) -> a));
    }

    private NewsArticle require(Long id) {
        return articleRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Article", id));
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
