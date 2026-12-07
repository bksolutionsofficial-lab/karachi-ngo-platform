package com.ngo.platform.project;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.ContentMapper;
import com.ngo.platform.common.ContentQuery;
import com.ngo.platform.common.HtmlSanitizer;
import com.ngo.platform.common.SlugUtil;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.common.enums.PublishStatus;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.program.ProgramRepository;
import com.ngo.platform.project.dto.ProjectCategoryResponse;
import com.ngo.platform.project.dto.ProjectRequest;
import com.ngo.platform.project.dto.ProjectResponse;
import com.ngo.platform.security.UserPrincipal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {

    private static final Set<String> SORTABLE = Set.of("title", "createdAt", "updatedAt", "startDate", "status");

    private final ProjectRepository repository;
    private final ProjectCategoryRepository categoryRepository;
    private final ProgramRepository programRepository;
    private final HtmlSanitizer htmlSanitizer;
    private final ContentMapper contentMapper;
    private final AuditService auditService;

    public ProjectService(ProjectRepository repository, ProjectCategoryRepository categoryRepository,
                          ProgramRepository programRepository, HtmlSanitizer htmlSanitizer,
                          ContentMapper contentMapper, AuditService auditService) {
        this.repository = repository;
        this.categoryRepository = categoryRepository;
        this.programRepository = programRepository;
        this.htmlSanitizer = htmlSanitizer;
        this.contentMapper = contentMapper;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectResponse> search(ContentQuery query) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Project>where((root, q, cb) -> cb.isNull(root.get("deletedAt")));
        if (query.q() != null && !query.q().isBlank()) {
            String like = "%" + query.q().toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("title")), like),
                    cb.like(cb.lower(root.get("slug")), like),
                    cb.like(cb.lower(root.get("location")), like)));
        }
        if (query.status() != null && !query.status().isBlank()) {
            String status = query.status().toUpperCase();
            if (status.equals("PLANNED") || status.equals("ACTIVE")
                    || status.equals("COMPLETED") || status.equals("ON_HOLD")) {
                Project.Status projectStatus = Project.Status.valueOf(status);
                spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), projectStatus));
            } else {
                PublishStatus publishStatus = PublishStatus.valueOf(status);
                spec = spec.and((root, q, cb) -> cb.equal(root.get("publishStatus"), publishStatus));
            }
        }
        if (query.categoryOrType() != null && !query.categoryOrType().isBlank()) {
            try {
                Long categoryId = Long.valueOf(query.categoryOrType());
                spec = spec.and((root, q, cb) -> cb.equal(root.get("categoryId"), categoryId));
            } catch (NumberFormatException ignored) {
                // Unknown filter value: leave the result set untouched rather than erroring.
            }
        }
        Map<Long, String> categories = categoryNames();
        return PageResponse.of(repository.findAll(spec, query.pageable()),
                project -> toResponse(project, categories));
    }

    @Transactional(readOnly = true)
    public ProjectResponse get(Long id) {
        return toResponse(require(id), categoryNames());
    }

    @Transactional
    public ProjectResponse create(ProjectRequest request, UserPrincipal actor) {
        Project project = new Project(SlugUtil.unique(SlugUtil.slugify(request.title()),
                repository::existsBySlugAndDeletedAtIsNull), request.title().trim());
        apply(project, request);
        project.setCreatedBy(actor.userId());
        project.setUpdatedBy(actor.userId());
        repository.save(project);
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.PROJECTS, "Project", project.getId(),
                "Created project " + project.getSlug(), null);
        return toResponse(project, categoryNames());
    }

    @Transactional
    public ProjectResponse update(Long id, ProjectRequest request, UserPrincipal actor) {
        Project project = require(id);
        project.setTitle(request.title().trim());
        apply(project, request);
        project.setUpdatedBy(actor.userId());
        repository.save(project);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.PROJECTS, "Project", id,
                "Updated project " + project.getSlug(), null);
        return toResponse(project, categoryNames());
    }

    @Transactional
    public ProjectResponse publish(Long id, boolean publish, UserPrincipal actor) {
        Project project = require(id);
        project.setPublishStatus(publish ? PublishStatus.PUBLISHED : PublishStatus.DRAFT);
        project.setPublishedAt(publish ? Instant.now() : null);
        project.setUpdatedBy(actor.userId());
        repository.save(project);
        auditService.record(publish ? AuditAction.CONTENT_PUBLISHED : AuditAction.CONTENT_UNPUBLISHED,
                AuditModule.PROJECTS, "Project", id,
                (publish ? "Published " : "Unpublished ") + project.getSlug(), null);
        return toResponse(project, categoryNames());
    }

    @Transactional
    public void delete(Long id, UserPrincipal actor) {
        Project project = require(id);
        project.setDeletedAt(Instant.now());
        project.setPublishStatus(PublishStatus.ARCHIVED);
        project.setUpdatedBy(actor.userId());
        repository.save(project);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.PROJECTS, "Project", id,
                "Deleted project " + project.getSlug(), null);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> publicList(Long categoryId) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Project>where((root, q, cb) -> cb.and(
                        cb.isNull(root.get("deletedAt")),
                        cb.equal(root.get("publishStatus"), PublishStatus.PUBLISHED)));
        if (categoryId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("categoryId"), categoryId));
        }
        Map<Long, String> categories = categoryNames();
        return repository.findAll(spec, org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.DESC, "publishedAt")).stream()
                .map(project -> toResponse(project, categories))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectResponse publicDetail(String slug) {
        Project project = repository.findBySlugAndDeletedAtIsNull(slug)
                .filter(Project::isPubliclyVisible)
                .orElseThrow(() -> new ResourceNotFoundException("Project", slug));
        return toResponse(project, categoryNames());
    }

    @Transactional(readOnly = true)
    public List<ProjectCategoryResponse> categories() {
        return categoryRepository.findAll().stream().map(ProjectCategoryResponse::from).toList();
    }

    @Transactional
    public ProjectCategoryResponse createCategory(String name) {
        String slug = SlugUtil.unique(SlugUtil.slugify(name), categoryRepository::existsBySlug);
        return ProjectCategoryResponse.from(categoryRepository.save(ProjectCategory.of(slug, name.trim())));
    }

    @Transactional(readOnly = true)
    public long countPublished() {
        return repository.countByPublishStatusAndDeletedAtIsNull(PublishStatus.PUBLISHED);
    }

    private void apply(Project project, ProjectRequest request) {
        project.setCategoryId(request.categoryId());
        if (request.programId() != null
                && programRepository.findByIdAndDeletedAtIsNull(request.programId()).isEmpty()) {
            throw new BusinessRuleException("The selected program does not exist");
        }
        project.setProgramId(request.programId());
        project.setShortDescription(trim(request.shortDescription()));
        project.setDescriptionHtml(htmlSanitizer.sanitize(request.descriptionHtml()));
        project.setCoverImageId(request.coverImageId());
        project.setLocation(trim(request.location()));
        if (request.status() != null) {
            project.setStatus(Project.Status.valueOf(request.status()));
        }
        if (request.startDate() != null && request.endDate() != null
                && request.endDate().isBefore(request.startDate())) {
            throw new BusinessRuleException("The end date cannot be before the start date");
        }
        project.setStartDate(request.startDate());
        project.setEndDate(request.endDate());
        project.setBudgetAmount(request.budgetAmount());
        project.setSpentAmount(request.spentAmount());
        project.setBeneficiaryCount(request.beneficiaryCount());
        project.setFeatured(request.featured());
        project.setSeoTitle(trim(request.seoTitle()));
        project.setSeoDescription(trim(request.seoDescription()));
    }

    private ProjectResponse toResponse(Project project, Map<Long, String> categories) {
        return ProjectResponse.from(project, contentMapper.mediaUrl(project.getCoverImageId()),
                project.getCategoryId() == null ? null : categories.get(project.getCategoryId()));
    }

    private Map<Long, String> categoryNames() {
        return categoryRepository.findAll().stream()
                .collect(Collectors.toMap(ProjectCategory::getId, ProjectCategory::getName, (a, b) -> a));
    }

    private Project require(Long id) {
        return repository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", id));
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
