package com.ngo.platform.cms;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.cms.dto.HomepageSectionDto;
import com.ngo.platform.cms.dto.NavigationItemDto;
import com.ngo.platform.cms.dto.PageRequestDto;
import com.ngo.platform.cms.dto.PageResponseDto;
import com.ngo.platform.cms.dto.PublicPageDto;
import com.ngo.platform.common.ContentMapper;
import com.ngo.platform.common.HtmlSanitizer;
import com.ngo.platform.common.SlugUtil;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.common.enums.PublishStatus;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ConflictException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.security.UserPrincipal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * CMS content: pages, homepage sections and navigation.
 *
 * <p>HTML authored in the admin editor is sanitised before persistence, slugs are server-generated,
 * and revisions are recorded on every structural save so content can be recovered.
 */
@Service
public class CmsService {

    private final CmsPageRepository pageRepository;
    private final PageRevisionRepository revisionRepository;
    private final HomepageSectionRepository sectionRepository;
    private final NavigationItemRepository navigationRepository;
    private final HtmlSanitizer htmlSanitizer;
    private final ContentMapper contentMapper;
    private final AuditService auditService;

    public CmsService(CmsPageRepository pageRepository, PageRevisionRepository revisionRepository,
                      HomepageSectionRepository sectionRepository,
                      NavigationItemRepository navigationRepository, HtmlSanitizer htmlSanitizer,
                      ContentMapper contentMapper, AuditService auditService) {
        this.pageRepository = pageRepository;
        this.revisionRepository = revisionRepository;
        this.sectionRepository = sectionRepository;
        this.navigationRepository = navigationRepository;
        this.htmlSanitizer = htmlSanitizer;
        this.contentMapper = contentMapper;
        this.auditService = auditService;
    }

    // =================================================================
    // Pages — admin
    // =================================================================

    @Transactional(readOnly = true)
    public PageResponse<PageResponseDto> listPages(String query, PublishStatus status, Pageable pageable) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<CmsPage>where((root, q, cb) -> cb.isNull(root.get("deletedAt")));
        if (query != null && !query.isBlank()) {
            String like = "%" + query.trim().toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("title")), like),
                    cb.like(cb.lower(root.get("slug")), like)));
        }
        if (status != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        return PageResponse.of(pageRepository.findAll(spec, pageable), this::toDto);
    }

    @Transactional(readOnly = true)
    public PageResponseDto getPage(Long id) {
        return toDto(requirePage(id));
    }

    /** Only page-scoped snapshots, most recent first. */
    @Transactional(readOnly = true)
    public List<PageRevision> pageRevisions(Long id) {
        requirePage(id);
        return revisionRepository.findTop20ByPageIdOrderByCreatedAtDesc(id);
    }

    @Transactional
    public PageResponseDto createPage(PageRequestDto request, UserPrincipal actor) {
        CmsPage page = new CmsPage();
        applyPageRequest(page, request);
        page.setSlug(SlugUtil.unique(SlugUtil.slugify(request.title()),
                slug -> pageRepository.existsBySlugAndDeletedAtIsNull(slug)));
        page.setStatus(PublishStatus.DRAFT);
        page.setCreatedBy(actor.userId());
        page.setUpdatedBy(actor.userId());
        pageRepository.save(page);
        revisionRepository.save(new PageRevision(page.getId(), page.getTitle(), page.getContentHtml(), actor.userId()));
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.CMS, "CmsPage", page.getId(),
                "Created page " + page.getSlug(), null);
        return toDto(page);
    }

    @Transactional
    public PageResponseDto updatePage(Long id, PageRequestDto request, UserPrincipal actor) {
        CmsPage page = requirePage(id);
        applyPageRequest(page, request);
        page.setUpdatedBy(actor.userId());
        pageRepository.save(page);
        revisionRepository.save(new PageRevision(page.getId(), page.getTitle(), page.getContentHtml(), actor.userId()));
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.CMS, "CmsPage", page.getId(),
                "Updated page " + page.getSlug(), null);
        return toDto(page);
    }

    @Transactional
    public PageResponseDto publishPage(Long id, boolean publish, UserPrincipal actor) {
        CmsPage page = requirePage(id);
        if ("SYSTEM".equals(page.getPageType().name()) && !publish) {
            throw new BusinessRuleException("System pages cannot be unpublished; archive them instead");
        }
        page.setStatus(publish ? PublishStatus.PUBLISHED : PublishStatus.DRAFT);
        page.setPublishedAt(publish ? Instant.now() : null);
        if (publish) {
            page.setScheduledPublishAt(null);
        }
        page.setUpdatedBy(actor.userId());
        pageRepository.save(page);
        auditService.record(publish ? AuditAction.CONTENT_PUBLISHED : AuditAction.CONTENT_UNPUBLISHED,
                AuditModule.CMS, "CmsPage", page.getId(),
                (publish ? "Published " : "Unpublished ") + page.getSlug(), null);
        return toDto(page);
    }

    @Transactional
    public void deletePage(Long id, UserPrincipal actor) {
        CmsPage page = requirePage(id);
        if (page.getPageType() == CmsPage.PageType.SYSTEM
                || page.getPageType() == CmsPage.PageType.LEGAL) {
            throw new BusinessRuleException("Legal and system pages cannot be deleted");
        }
        page.setDeletedAt(Instant.now());
        page.setStatus(PublishStatus.ARCHIVED);
        page.setUpdatedBy(actor.userId());
        pageRepository.save(page);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.CMS, "CmsPage", id,
                "Deleted page " + page.getSlug(), null);
    }

    private void applyPageRequest(CmsPage page, PageRequestDto request) {
        page.setTitle(request.title().trim());
        page.setSubtitle(trim(request.subtitle()));
        page.setExcerpt(trim(request.excerpt()));
        page.setContentHtml(htmlSanitizer.sanitize(request.contentHtml()));
        if (request.pageType() != null) {
            page.setPageType(CmsPage.PageType.valueOf(request.pageType()));
        }
        if (request.template() != null && !request.template().isBlank()) {
            page.setTemplate(request.template());
        }
        page.setHeroImageId(request.heroImageId());
        page.setSeoTitle(trim(request.seoTitle()));
        page.setSeoDescription(trim(request.seoDescription()));
        page.setOgImageId(request.ogImageId());
        page.setNoIndex(request.noIndex());
        page.setShowInNavigation(request.showInNavigation());
        if (request.sortOrder() != null) {
            page.setSortOrder(request.sortOrder());
        }
        page.setScheduledPublishAt(request.scheduledPublishAt());
    }

    private PageResponseDto toDto(CmsPage page) {
        return PageResponseDto.from(page, contentMapper.mediaUrl(page.getHeroImageId()),
                contentMapper.mediaUrl(page.getOgImageId()));
    }

    // =================================================================
    // Pages — public
    // =================================================================

    @Transactional(readOnly = true)
    public PublicPageDto publicPage(String slug) {
        CmsPage page = pageRepository.findBySlugAndDeletedAtIsNull(slug)
                .filter(CmsPage::isPubliclyVisible)
                .orElseThrow(() -> new ResourceNotFoundException("Page", slug));
        return new PublicPageDto(page.getSlug(), page.getTitle(), page.getSubtitle(), page.getExcerpt(),
                page.getContentHtml(), page.getPageType().name(), contentMapper.mediaUrl(page.getHeroImageId()),
                page.getSeoTitle(), page.getSeoDescription(), contentMapper.mediaUrl(page.getOgImageId()),
                page.isNoIndex(), page.getPublishedAt(), page.getUpdatedAt());
    }

    /** Slugs of every published page, used for sitemap generation. */
    @Transactional(readOnly = true)
    public List<Map.Entry<String, Instant>> publishedSlugs() {
        var spec = org.springframework.data.jpa.domain.Specification
                .<CmsPage>where((root, q, cb) -> cb.and(
                        cb.isNull(root.get("deletedAt")),
                        cb.equal(root.get("status"), PublishStatus.PUBLISHED),
                        cb.isFalse(root.get("noIndex"))));
        return pageRepository.findAll(spec).stream()
                .map(page -> Map.entry(page.getSlug(), page.getUpdatedAt()))
                .toList();
    }

    // =================================================================
    // Homepage sections
    // =================================================================

    @Transactional(readOnly = true)
    public List<HomepageSectionDto> adminHomepageSections() {
        return sectionRepository.findAllByOrderBySortOrderAsc().stream()
                .map(section -> HomepageSectionDto.from(section, contentMapper.mediaUrl(section.getImageId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<HomepageSectionDto> publicHomepageSections() {
        return sectionRepository.findByEnabledTrueOrderBySortOrderAsc().stream()
                .map(section -> HomepageSectionDto.from(section, contentMapper.mediaUrl(section.getImageId())))
                .toList();
    }

    /**
     * Create an additional homepage section.
     *
     * <p>The table allows many rows of one type — a hero, a second hero, a third — because
     * {@code section_key} is unique but {@code section_type} is not. A visitor should see one
     * headline at a time and scroll through the rest, which is what the public page does with
     * every enabled HERO row.
     *
     * <p>Only HERO may be created this way. The other types are structural: the homepage
     * renders exactly one programmes block, one news block, and so on, driven by the sections
     * the seed defines. Letting an editor add a second NEWS block would create a section
     * nothing renders, and a form that saves data no one can see is worse than no form.
     */
    @Transactional
    public HomepageSectionDto createSection(HomepageSectionDto request, UserPrincipal actor) {
        if (!"HERO".equals(request.sectionType())) {
            throw new IllegalArgumentException(
                    "Only HERO sections can be added. Every other type is a single structural "
                            + "block; edit the existing one instead.");
        }
        String key = uniqueSectionKey(request.sectionKey());
        HomepageSection section = new HomepageSection();
        section.setSectionKey(key);
        section.setSectionType("HERO");
        section.setTitle(trim(request.title()));
        section.setSubtitle(trim(request.subtitle()));
        section.setBody(htmlSanitizer.sanitize(request.body()));
        section.setImageId(request.imageId());
        section.setCtaLabel(trim(request.ctaLabel()));
        section.setCtaUrl(trim(request.ctaUrl()));
        section.setSecondaryCtaLabel(trim(request.secondaryCtaLabel()));
        section.setSecondaryCtaUrl(trim(request.secondaryCtaUrl()));
        section.setSortOrder(request.sortOrder() == null ? 0 : request.sortOrder());
        section.setEnabled(request.enabled());
        sectionRepository.save(section);
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.CMS, "HomepageSection",
                section.getId(), "Created homepage section " + key, null);
        return HomepageSectionDto.from(section, contentMapper.mediaUrl(section.getImageId()));
    }

    @Transactional
    public void deleteSection(Long id, UserPrincipal actor) {
        HomepageSection section = sectionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Homepage section", id));
        if (!"HERO".equals(section.getSectionType())) {
            throw new IllegalArgumentException(
                    "Only HERO sections can be deleted. The other sections are structural.");
        }
        // The homepage must always have a headline. Allowing the last hero to be removed
        // would leave the top of the site blank with no explanation in the UI.
        long heroes = sectionRepository.findBySectionTypeOrderBySortOrderAsc("HERO").size();
        if (heroes <= 1) {
            throw new IllegalArgumentException(
                    "This is the only hero slide. Add another before deleting this one.");
        }
        sectionRepository.delete(section);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.CMS, "HomepageSection", id,
                "Deleted homepage section " + section.getSectionKey(), null);
    }

    /** Suffix a key until it is free, so an editor never sees a constraint violation. */
    private String uniqueSectionKey(String requested) {
        String base = (requested == null || requested.isBlank()) ? "hero" : requested.trim();
        String candidate = base;
        int suffix = 2;
        while (sectionRepository.findBySectionKey(candidate).isPresent()) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }

    @Transactional
    public HomepageSectionDto updateSection(Long id, HomepageSectionDto request, UserPrincipal actor) {
        HomepageSection section = sectionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Homepage section", id));
        section.setTitle(trim(request.title()));
        section.setSubtitle(trim(request.subtitle()));
        section.setBody(htmlSanitizer.sanitize(request.body()));
        section.setImageId(request.imageId());
        section.setCtaLabel(trim(request.ctaLabel()));
        section.setCtaUrl(trim(request.ctaUrl()));
        section.setSecondaryCtaLabel(trim(request.secondaryCtaLabel()));
        section.setSecondaryCtaUrl(trim(request.secondaryCtaUrl()));
        if (request.sortOrder() != null) {
            section.setSortOrder(request.sortOrder());
        }
        section.setEnabled(request.enabled());
        sectionRepository.save(section);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.CMS, "HomepageSection", id,
                "Updated homepage section " + section.getSectionKey(), null);
        return HomepageSectionDto.from(section, contentMapper.mediaUrl(section.getImageId()));
    }

    // =================================================================
    // Navigation
    // =================================================================

    @Transactional(readOnly = true)
    public List<NavigationItemDto> navigation(String location) {
        List<NavigationItem> items = navigationRepository.findByLocationOrderBySortOrderAsc(location);
        Map<Long, List<NavigationItem>> byParent = new LinkedHashMap<>();
        for (NavigationItem item : items) {
            byParent.computeIfAbsent(item.getParentId() == null ? 0L : item.getParentId(),
                    key -> new java.util.ArrayList<>()).add(item);
        }
        return buildTree(byParent, 0L);
    }

    @Transactional(readOnly = true)
    public List<NavigationItemDto> publicNavigation(String location) {
        List<NavigationItem> items = navigationRepository.findByLocationAndVisibleTrueOrderBySortOrderAsc(location);
        Map<Long, List<NavigationItem>> byParent = new LinkedHashMap<>();
        for (NavigationItem item : items) {
            if (item.isVisible()) {
                byParent.computeIfAbsent(item.getParentId() == null ? 0L : item.getParentId(),
                        key -> new java.util.ArrayList<>()).add(item);
            }
        }
        return buildTree(byParent, 0L);
    }

    private List<NavigationItemDto> buildTree(Map<Long, List<NavigationItem>> byParent, Long parentId) {
        return byParent.getOrDefault(parentId, List.of()).stream()
                .map(item -> NavigationItemDto.from(item, buildTree(byParent, item.getId())))
                .toList();
    }

    @Transactional
    public NavigationItemDto createNavigation(NavigationItemDto request, UserPrincipal actor) {
        NavigationItem item = NavigationItem.create(request.location(), request.parentId(),
                request.label().trim(), safeUrl(request.url()),
                request.sortOrder() == null ? 0 : request.sortOrder(), request.visible(),
                request.openNewTab());
        navigationRepository.save(item);
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.CMS, "NavigationItem", item.getId(),
                "Added navigation item " + item.getLabel(), null);
        return NavigationItemDto.from(item, List.of());
    }

    @Transactional
    public NavigationItemDto updateNavigation(Long id, NavigationItemDto request, UserPrincipal actor) {
        NavigationItem item = navigationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Navigation item", id));
        item.setLabel(request.label().trim());
        item.setUrl(safeUrl(request.url()));
        item.setSortOrder(request.sortOrder() == null ? item.getSortOrder() : request.sortOrder());
        item.setVisible(request.visible());
        item.setOpenNewTab(request.openNewTab());
        navigationRepository.save(item);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.CMS, "NavigationItem", id,
                "Updated navigation item " + item.getLabel(), null);
        return NavigationItemDto.from(item, List.of());
    }

    @Transactional
    public void deleteNavigation(Long id, UserPrincipal actor) {
        NavigationItem item = navigationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Navigation item", id));
        navigationRepository.delete(item);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.CMS, "NavigationItem", id,
                "Deleted navigation item " + item.getLabel(), null);
    }

    /** Prevents javascript: and data: URLs in navigation and CTAs. */
    private static String safeUrl(String url) {
        if (url == null || url.isBlank()) {
            throw new BusinessRuleException("A URL is required");
        }
        String trimmed = url.trim();
        if (trimmed.startsWith("/") || trimmed.startsWith("https://") || trimmed.startsWith("http://")
                || trimmed.startsWith("mailto:") || trimmed.startsWith("tel:")) {
            return trimmed;
        }
        throw new BusinessRuleException("URLs must be relative or use http(s), mailto or tel");
    }

    private CmsPage requirePage(Long id) {
        return pageRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Page", id));
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }


}

