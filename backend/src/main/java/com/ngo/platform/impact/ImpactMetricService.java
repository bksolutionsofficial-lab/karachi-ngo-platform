package com.ngo.platform.impact;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.exception.ConflictException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.impact.dto.ImpactMetricRequest;
import com.ngo.platform.impact.dto.ImpactMetricResponse;
import com.ngo.platform.impact.dto.PublicImpactMetricDto;
import com.ngo.platform.security.UserPrincipal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Impact metrics: the four headline numbers on the homepage.
 *
 * <p>The read path for the public site is deliberately strict — {@link #publicMetrics()} returns
 * only rows where an editor has published the metric <em>and</em> recorded its source. An empty
 * list is a normal answer, and the homepage hides the section rather than showing zeros or
 * plausible-looking placeholders.
 */
@Service
public class ImpactMetricService {

    private final ImpactMetricRepository repository;
    private final AuditService auditService;

    public ImpactMetricService(ImpactMetricRepository repository, AuditService auditService) {
        this.repository = repository;
        this.auditService = auditService;
    }

    /** Every metric on the public homepage. Filtered, never padded. */
    @Transactional(readOnly = true)
    public List<PublicImpactMetricDto> publicMetrics() {
        return repository
                .findByPublishedTrueAndDeletedAtIsNullAndSourceIsNotNullOrderBySortOrderAscIdAsc()
                .stream()
                .filter(ImpactMetric::isPubliclyVisible)
                .map(PublicImpactMetricDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ImpactMetricResponse> adminMetrics() {
        return repository.findByDeletedAtIsNullOrderBySortOrderAscIdAsc().stream()
                .map(ImpactMetricResponse::from)
                .toList();
    }

    @Transactional
    public ImpactMetricResponse create(ImpactMetricRequest request, UserPrincipal actor) {
        if (repository.existsByMetricKeyAndDeletedAtIsNull(request.metricKey())) {
            throw new ConflictException("A metric with key '" + request.metricKey() + "' already exists");
        }
        ImpactMetric metric = new ImpactMetric(request.metricKey(), request.label().trim(),
                request.value());
        apply(metric, request);
        metric.setCreatedBy(actor.userId());
        metric.setUpdatedBy(actor.userId());
        repository.save(metric);
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.CMS, "ImpactMetric",
                metric.getId(), "Created impact metric " + metric.getMetricKey(), null);
        return ImpactMetricResponse.from(metric);
    }

    @Transactional
    public ImpactMetricResponse update(Long id, ImpactMetricRequest request, UserPrincipal actor) {
        ImpactMetric metric = repository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Impact metric", id));
        if (repository.existsByMetricKeyAndDeletedAtIsNullAndIdNot(request.metricKey(), id)) {
            throw new ConflictException("A metric with key '" + request.metricKey() + "' already exists");
        }
        metric.setMetricKey(request.metricKey());
        metric.setLabel(request.label().trim());
        metric.setValue(request.value());
        apply(metric, request);
        metric.setUpdatedBy(actor.userId());
        repository.save(metric);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.CMS, "ImpactMetric", id,
                "Updated impact metric " + metric.getMetricKey(), null);
        return ImpactMetricResponse.from(metric);
    }

    /** Soft delete: the audit trail keeps referring to the row by id. */
    @Transactional
    public void delete(Long id, UserPrincipal actor) {
        ImpactMetric metric = repository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Impact metric", id));
        metric.setDeletedAt(java.time.Instant.now());
        metric.setUpdatedBy(actor.userId());
        repository.save(metric);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.CMS, "ImpactMetric", id,
                "Deleted impact metric " + metric.getMetricKey(), null);
    }

    private void apply(ImpactMetric metric, ImpactMetricRequest request) {
        metric.setUnit(trim(request.unit()));
        metric.setDescription(trim(request.description()));
        metric.setSource(trim(request.source()));
        metric.setVerifiedOn(request.verifiedOn());
        metric.setSortOrder(request.sortOrder() == null ? 0 : request.sortOrder());
        metric.setPublished(request.published());
    }

    private static String trim(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
