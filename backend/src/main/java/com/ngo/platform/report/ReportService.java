package com.ngo.platform.report;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.ContentMapper;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.common.enums.PublishStatus;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.media.Media;
import com.ngo.platform.media.MediaRepository;
import com.ngo.platform.report.dto.ReportRequest;
import com.ngo.platform.report.dto.ReportResponse;
import com.ngo.platform.security.UserPrincipal;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Public transparency documents. Only PDF/DOCX/XLSX media may be attached, so a report can never
 * be a disguised HTML or executable payload.
 */
@Service
public class ReportService {

    private final TransparencyReportRepository repository;
    private final MediaRepository mediaRepository;
    private final ContentMapper contentMapper;
    private final AuditService auditService;

    public ReportService(TransparencyReportRepository repository, MediaRepository mediaRepository,
                         ContentMapper contentMapper, AuditService auditService) {
        this.repository = repository;
        this.mediaRepository = mediaRepository;
        this.contentMapper = contentMapper;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> adminList() {
        return repository.findAllByDeletedAtIsNullOrderByPeriodYearDescCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReportResponse get(Long id) {
        return toResponse(require(id));
    }

    @Transactional
    public ReportResponse create(ReportRequest request, UserPrincipal actor) {
        Media media = requireDocument(request.documentMediaId());
        TransparencyReport report = new TransparencyReport(
                TransparencyReport.Type.valueOf(request.reportType()), request.title().trim(),
                media.getId(), request.periodYear());
        report.setDescription(trim(request.description()));
        report.setCreatedBy(actor.userId());
        repository.save(report);
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.REPORTS, "TransparencyReport",
                report.getId(), "Created report " + report.getTitle(), null);
        return toResponse(report);
    }

    @Transactional
    public ReportResponse update(Long id, ReportRequest request, UserPrincipal actor) {
        TransparencyReport report = require(id);
        Media media = requireDocument(request.documentMediaId());
        report.setReportType(TransparencyReport.Type.valueOf(request.reportType()));
        report.setTitle(request.title().trim());
        report.setDescription(trim(request.description()));
        report.setDocumentMediaId(media.getId());
        report.setPeriodYear(request.periodYear());
        repository.save(report);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.REPORTS, "TransparencyReport", id,
                "Updated report " + report.getTitle(), null);
        return toResponse(report);
    }

    @Transactional
    public ReportResponse publish(Long id, boolean publish, UserPrincipal actor) {
        TransparencyReport report = require(id);
        report.setStatus(publish ? PublishStatus.PUBLISHED : PublishStatus.DRAFT);
        report.setPublishedAt(publish ? Instant.now() : null);
        repository.save(report);
        auditService.record(publish ? AuditAction.CONTENT_PUBLISHED : AuditAction.CONTENT_UNPUBLISHED,
                AuditModule.REPORTS, "TransparencyReport", id,
                (publish ? "Published " : "Unpublished ") + report.getTitle(), null);
        return toResponse(report);
    }

    @Transactional
    public void delete(Long id, UserPrincipal actor) {
        TransparencyReport report = require(id);
        report.setDeletedAt(Instant.now());
        repository.save(report);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.REPORTS, "TransparencyReport", id,
                "Deleted report " + report.getTitle(), null);
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> publicList(String type) {
        return repository.findAllByDeletedAtIsNullOrderByPeriodYearDescCreatedAtDesc().stream()
                .filter(TransparencyReport::isPubliclyVisible)
                .filter(report -> type == null || type.isBlank()
                        || report.getReportType().name().equalsIgnoreCase(type))
                .map(this::toResponse)
                .toList();
    }

    /** Public download metadata; increments the counter and returns the media to stream. */
    @Transactional
    public Media recordDownload(Long id) {
        TransparencyReport report = repository.findByIdAndDeletedAtIsNull(id)
                .filter(TransparencyReport::isPubliclyVisible)
                .orElseThrow(() -> new ResourceNotFoundException("Report", id));
        Media media = mediaRepository.findByIdAndDeletedAtIsNull(report.getDocumentMediaId())
                .orElseThrow(() -> new ResourceNotFoundException("Report document", report.getDocumentMediaId()));
        report.incrementDownloads();
        repository.save(report);
        auditService.record(AuditAction.REPORT_DOWNLOADED, AuditModule.REPORTS, "TransparencyReport", id,
                "Report downloaded: " + report.getTitle(), null);
        return media;
    }

    @Transactional(readOnly = true)
    public long countPublished() {
        return repository.countByStatusAndDeletedAtIsNull(PublishStatus.PUBLISHED);
    }

    private Media requireDocument(Long mediaId) {
        Media media = mediaRepository.findByIdAndDeletedAtIsNull(mediaId)
                .orElseThrow(() -> new ResourceNotFoundException("Media", mediaId));
        if (!List.of("application/pdf",
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
                .contains(media.getContentType())) {
            throw new BusinessRuleException("Reports must be uploaded as PDF, DOCX or XLSX");
        }
        return media;
    }

    private ReportResponse toResponse(TransparencyReport report) {
        Media media = mediaRepository.findById(report.getDocumentMediaId()).orElse(null);
        String url = media == null ? null : contentMapper.mediaUrl(media.getId());
        return ReportResponse.from(report, url, media == null ? null : media.getOriginalFilename(),
                media == null ? 0 : media.getSizeBytes());
    }

    private TransparencyReport require(Long id) {
        return repository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Report", id));
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
