package com.ngo.platform.event;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.ContentMapper;
import com.ngo.platform.common.ContentQuery;
import com.ngo.platform.common.HtmlSanitizer;
import com.ngo.platform.common.SlugUtil;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.event.dto.EventRequest;
import com.ngo.platform.event.dto.EventResponse;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.security.UserPrincipal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EventService {

    private final EventRepository repository;
    private final HtmlSanitizer htmlSanitizer;
    private final ContentMapper contentMapper;
    private final AuditService auditService;

    public EventService(EventRepository repository, HtmlSanitizer htmlSanitizer,
                        ContentMapper contentMapper, AuditService auditService) {
        this.repository = repository;
        this.htmlSanitizer = htmlSanitizer;
        this.contentMapper = contentMapper;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<EventResponse> search(ContentQuery query) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Event>where((root, q, cb) -> cb.isNull(root.get("deletedAt")));
        if (query.q() != null && !query.q().isBlank()) {
            String like = "%" + query.q().toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("title")), like),
                    cb.like(cb.lower(root.get("locationName")), like)));
        }
        if (query.status() != null && !query.status().isBlank()) {
            Event.Status status = Event.Status.valueOf(query.status().toUpperCase());
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        return PageResponse.of(repository.findAll(spec, query.pageable()),
                event -> toResponse(event));
    }

    @Transactional(readOnly = true)
    public EventResponse get(Long id) {
        return toResponse(require(id));
    }

    @Transactional
    public EventResponse create(EventRequest request, UserPrincipal actor) {
        Event event = new Event(SlugUtil.unique(SlugUtil.slugify(request.title()),
                repository::existsBySlugAndDeletedAtIsNull), request.title().trim(), request.startsAt());
        apply(event, request);
        event.setCreatedBy(actor.userId());
        event.setUpdatedBy(actor.userId());
        repository.save(event);
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.EVENTS, "Event", event.getId(),
                "Created event " + event.getSlug(), null);
        return toResponse(event);
    }

    @Transactional
    public EventResponse update(Long id, EventRequest request, UserPrincipal actor) {
        Event event = require(id);
        event.setTitle(request.title().trim());
        event.setStartsAt(request.startsAt());
        apply(event, request);
        event.setUpdatedBy(actor.userId());
        repository.save(event);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.EVENTS, "Event", id,
                "Updated event " + event.getSlug(), null);
        return toResponse(event);
    }

    @Transactional
    public EventResponse publish(Long id, boolean publish, UserPrincipal actor) {
        Event event = require(id);
        event.setStatus(publish ? Event.Status.PUBLISHED : Event.Status.DRAFT);
        event.setPublishedAt(publish ? Instant.now() : null);
        event.setUpdatedBy(actor.userId());
        repository.save(event);
        auditService.record(publish ? AuditAction.CONTENT_PUBLISHED : AuditAction.CONTENT_UNPUBLISHED,
                AuditModule.EVENTS, "Event", id, (publish ? "Published " : "Unpublished ")
                        + event.getSlug(), null);
        return toResponse(event);
    }

    @Transactional
    public EventResponse cancel(Long id, UserPrincipal actor) {
        Event event = require(id);
        event.setStatus(Event.Status.CANCELLED);
        event.setUpdatedBy(actor.userId());
        repository.save(event);
        auditService.record(AuditAction.CONTENT_UNPUBLISHED, AuditModule.EVENTS, "Event", id,
                "Cancelled event " + event.getSlug(), null);
        return toResponse(event);
    }

    @Transactional
    public void delete(Long id, UserPrincipal actor) {
        Event event = require(id);
        event.setDeletedAt(Instant.now());
        repository.save(event);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.EVENTS, "Event", id,
                "Deleted event " + event.getSlug(), null);
    }

    @Transactional(readOnly = true)
    public List<EventResponse> publicUpcoming() {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Event>where((root, q, cb) -> cb.and(
                        cb.isNull(root.get("deletedAt")),
                        cb.equal(root.get("status"), Event.Status.PUBLISHED)));
        return repository.findAll(spec, org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.ASC, "startsAt")).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public EventResponse publicDetail(String slug) {
        Event event = repository.findBySlugAndDeletedAtIsNull(slug)
                .filter(Event::isPubliclyVisible)
                .orElseThrow(() -> new ResourceNotFoundException("Event", slug));
        return toResponse(event);
    }

    @Transactional(readOnly = true)
    public long countPublished() {
        return repository.countByStatusAndDeletedAtIsNull(Event.Status.PUBLISHED);
    }

    @Transactional(readOnly = true)
    public List<EventResponse> upcomingForDashboard() {
        return repository.findTop5ByStatusAndStartsAtAfterAndDeletedAtIsNullOrderByStartsAtAsc(
                        Event.Status.PUBLISHED, Instant.now()).stream()
                .map(this::toResponse).toList();
    }

    private void apply(Event event, EventRequest request) {
        if (request.endsAt() != null && request.endsAt().isBefore(request.startsAt())) {
            throw new BusinessRuleException("The end time cannot be before the start time");
        }
        event.setDescriptionHtml(htmlSanitizer.sanitize(request.descriptionHtml()));
        event.setCoverImageId(request.coverImageId());
        event.setLocationName(trim(request.locationName()));
        event.setAddress(trim(request.address()));
        event.setEndsAt(request.endsAt());
        event.setRegistrationUrl(safeUrl(request.registrationUrl()));
        event.setCapacity(request.capacity());
        if (request.status() != null && event.getStatus() == Event.Status.DRAFT) {
            event.setStatus(Event.Status.valueOf(request.status()));
        }
        event.setFeatured(request.featured());
        event.setSeoTitle(trim(request.seoTitle()));
        event.setSeoDescription(trim(request.seoDescription()));
    }

    private static String safeUrl(String url) {
        if (url == null || url.isBlank()) {
            return null;
        }
        String trimmed = url.trim();
        if (trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("/")) {
            return trimmed;
        }
        throw new BusinessRuleException("Registration links must use http(s) or be relative");
    }

    private EventResponse toResponse(Event event) {
        return EventResponse.from(event, contentMapper.mediaUrl(event.getCoverImageId()));
    }

    private Event require(Long id) {
        return repository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Event", id));
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
