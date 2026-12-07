package com.ngo.platform.program;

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
import com.ngo.platform.program.dto.ProgramRequest;
import com.ngo.platform.program.dto.ProgramResponse;
import com.ngo.platform.project.ProjectRepository;
import com.ngo.platform.security.UserPrincipal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProgramService {

    private static final Set<String> SORTABLE = Set.of("title", "sortOrder", "createdAt", "updatedAt", "publishedAt");

    private final ProgramRepository repository;
    private final ProjectRepository projectRepository;
    private final HtmlSanitizer htmlSanitizer;
    private final ContentMapper contentMapper;
    private final AuditService auditService;

    public ProgramService(ProgramRepository repository, ProjectRepository projectRepository,
                          HtmlSanitizer htmlSanitizer, ContentMapper contentMapper, AuditService auditService) {
        this.repository = repository;
        this.projectRepository = projectRepository;
        this.htmlSanitizer = htmlSanitizer;
        this.contentMapper = contentMapper;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProgramResponse> search(ContentQuery query) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Program>where((root, q, cb) -> cb.isNull(root.get("deletedAt")));
        if (query.q() != null && !query.q().isBlank()) {
            String like = "%" + query.q().toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("title")), like),
                    cb.like(cb.lower(root.get("slug")), like),
                    cb.like(cb.lower(root.get("shortDescription")), like)));
        }
        if (query.status() != null && !query.status().isBlank()) {
            PublishStatus status = PublishStatus.valueOf(query.status().toUpperCase());
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        return PageResponse.of(repository.findAll(spec, query.pageable()), this::toResponse);
    }

    @Transactional(readOnly = true)
    public ProgramResponse get(Long id) {
        return toResponse(require(id));
    }

    @Transactional
    public ProgramResponse create(ProgramRequest request, UserPrincipal actor) {
        Program program = new Program(SlugUtil.unique(SlugUtil.slugify(request.title()),
                repository::existsBySlugAndDeletedAtIsNull), request.title().trim());
        apply(program, request);
        program.setCreatedBy(actor.userId());
        program.setUpdatedBy(actor.userId());
        repository.save(program);
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.PROGRAMS, "Program", program.getId(),
                "Created program " + program.getSlug(), null);
        return toResponse(program);
    }

    @Transactional
    public ProgramResponse update(Long id, ProgramRequest request, UserPrincipal actor) {
        Program program = require(id);
        program.setTitle(request.title().trim());
        apply(program, request);
        program.setUpdatedBy(actor.userId());
        repository.save(program);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.PROGRAMS, "Program", program.getId(),
                "Updated program " + program.getSlug(), null);
        return toResponse(program);
    }

    @Transactional
    public ProgramResponse publish(Long id, boolean publish, UserPrincipal actor) {
        Program program = require(id);
        program.setStatus(publish ? PublishStatus.PUBLISHED : PublishStatus.DRAFT);
        program.setPublishedAt(publish ? Instant.now() : null);
        program.setUpdatedBy(actor.userId());
        repository.save(program);
        auditService.record(publish ? AuditAction.CONTENT_PUBLISHED : AuditAction.CONTENT_UNPUBLISHED,
                AuditModule.PROGRAMS, "Program", id, (publish ? "Published " : "Unpublished ")
                        + program.getSlug(), null);
        return toResponse(program);
    }

    @Transactional
    public void delete(Long id, UserPrincipal actor) {
        Program program = require(id);
        if (projectRepository.count() > 0) {
            long linked = projectRepository.findAll().stream()
                    .filter(project -> id.equals(project.getProgramId()) && !project.isDeleted())
                    .count();
            if (linked > 0) {
                throw new BusinessRuleException("Move the projects linked to this program before deleting it");
            }
        }
        program.setDeletedAt(Instant.now());
        program.setStatus(PublishStatus.ARCHIVED);
        program.setUpdatedBy(actor.userId());
        repository.save(program);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.PROGRAMS, "Program", id,
                "Deleted program " + program.getSlug(), null);
    }

    @Transactional(readOnly = true)
    public List<ProgramResponse> publicList() {
        return repository.findAllByDeletedAtIsNullOrderBySortOrderAsc().stream()
                .filter(Program::isPubliclyVisible)
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProgramResponse publicDetail(String slug) {
        Program program = repository.findBySlugAndDeletedAtIsNull(slug)
                .filter(Program::isPubliclyVisible)
                .orElseThrow(() -> new ResourceNotFoundException("Program", slug));
        return toResponse(program);
    }

    @Transactional(readOnly = true)
    public List<ProgramResponse> featured() {
        return repository.findTop6ByStatusAndDeletedAtIsNullOrderBySortOrderAsc(PublishStatus.PUBLISHED).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long countPublished() {
        return repository.findAll().stream().filter(Program::isPubliclyVisible).count();
    }

    private void apply(Program program, ProgramRequest request) {
        program.setShortDescription(trim(request.shortDescription()));
        program.setDescriptionHtml(htmlSanitizer.sanitize(request.descriptionHtml()));
        program.setIcon(trim(request.icon()));
        program.setCoverImageId(request.coverImageId());
        program.setFeatured(request.featured());
        program.setSortOrder(request.sortOrder() == null ? 0 : request.sortOrder());
        program.setSeoTitle(trim(request.seoTitle()));
        program.setSeoDescription(trim(request.seoDescription()));
    }

    private ProgramResponse toResponse(Program program) {
        return ProgramResponse.from(program, contentMapper.mediaUrl(program.getCoverImageId()));
    }

    private Program require(Long id) {
        return repository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Program", id));
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
