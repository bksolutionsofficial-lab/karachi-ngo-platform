package com.ngo.platform.inquiry;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.inquiry.dto.InquiryRequest;
import com.ngo.platform.inquiry.dto.InquiryResponse;
import com.ngo.platform.inquiry.dto.UpdateInquiryRequest;
import com.ngo.platform.mail.MailService;
import com.ngo.platform.notification.NotificationService;
import com.ngo.platform.security.CaptchaService;
import com.ngo.platform.security.UserPrincipal;
import java.time.Instant;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InquiryService {

    private final InquiryRepository repository;
    private final CaptchaService captchaService;
    private final NotificationService notificationService;
    private final MailService mailService;
    private final AuditService auditService;

    public InquiryService(InquiryRepository repository, CaptchaService captchaService,
                          NotificationService notificationService, MailService mailService,
                          AuditService auditService) {
        this.repository = repository;
        this.captchaService = captchaService;
        this.notificationService = notificationService;
        this.mailService = mailService;
        this.auditService = auditService;
    }

    @Transactional
    public InquiryResponse submit(InquiryRequest request, String ip) {
        captchaService.verify(request.captchaToken(), ip);
        Inquiry inquiry = new Inquiry(Inquiry.Type.valueOf(request.inquiryType()), request.fullName().trim(),
                request.email().trim().toLowerCase(), request.subject().trim(), request.message().trim());
        inquiry.setPhone(trim(request.phone()));
        inquiry.setOrganization(trim(request.organization()));
        inquiry.setIpAddress(ip);
        repository.save(inquiry);
        notificationService.notifyPermissionHolders("MANAGE_INQUIRY", "New " + inquiry.getInquiryType()
                .name().toLowerCase() + " inquiry", inquiry.getSubject(), "/admin/inquiries");
        mailService.sendInquiryAcknowledgement(inquiry.getEmail(), inquiry.getFullName(), inquiry.getSubject());
        auditService.recordForActor(null, inquiry.getEmail(), AuditAction.CONTENT_CREATED,
                AuditModule.INQUIRIES, "Inquiry", inquiry.getId(), "Public inquiry received", null);
        return InquiryResponse.from(inquiry);
    }

    @Transactional(readOnly = true)
    public PageResponse<InquiryResponse> list(String status, String type, String q, int page, int size) {
        var spec = org.springframework.data.jpa.domain.Specification.<Inquiry>where((root, query, cb) -> cb.conjunction());
        if (status != null && !status.isBlank()) {
            Inquiry.Status parsed = Inquiry.Status.valueOf(status.toUpperCase());
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), parsed));
        }
        if (type != null && !type.isBlank()) {
            Inquiry.Type parsed = Inquiry.Type.valueOf(type.toUpperCase());
            spec = spec.and((root, query, cb) -> cb.equal(root.get("inquiryType"), parsed));
        }
        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toLowerCase() + "%";
            spec = spec.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("fullName")), like),
                    cb.like(cb.lower(root.get("email")), like),
                    cb.like(cb.lower(root.get("subject")), like)));
        }
        return PageResponse.of(repository.findAll(spec,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                        Sort.by(Sort.Direction.DESC, "createdAt"))), InquiryResponse::from);
    }

    @Transactional(readOnly = true)
    public InquiryResponse get(Long id) {
        return InquiryResponse.from(require(id));
    }

    @Transactional
    public InquiryResponse update(Long id, UpdateInquiryRequest request, UserPrincipal actor) {
        Inquiry inquiry = require(id);
        String before = inquiry.getStatus().name();
        if (request.status() != null) {
            inquiry.setStatus(Inquiry.Status.valueOf(request.status()));
            if (inquiry.getStatus() == Inquiry.Status.RESPONDED) {
                inquiry.setRespondedAt(Instant.now());
            }
        }
        if (request.assignedTo() != null) {
            inquiry.setAssignedTo(request.assignedTo());
        }
        if (request.internalNotes() != null) {
            inquiry.setInternalNotes(request.internalNotes());
        }
        repository.save(inquiry);
        auditService.record(AuditAction.INQUIRY_STATUS_CHANGED, AuditModule.INQUIRIES, "Inquiry", id,
                "Inquiry status changed from " + before + " to " + inquiry.getStatus().name(), null);
        return InquiryResponse.from(inquiry);
    }

    @Transactional(readOnly = true)
    public long countNew() {
        return repository.countByStatus(Inquiry.Status.NEW);
    }

    private Inquiry require(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Inquiry", id));
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
