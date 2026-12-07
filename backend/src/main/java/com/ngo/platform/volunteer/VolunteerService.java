package com.ngo.platform.volunteer;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.notification.NotificationService;
import com.ngo.platform.security.CaptchaService;
import com.ngo.platform.security.UserPrincipal;
import com.ngo.platform.volunteer.dto.ReviewApplicationRequest;
import com.ngo.platform.volunteer.dto.VolunteerApplicationRequest;
import com.ngo.platform.volunteer.dto.VolunteerApplicationResponse;
import com.ngo.platform.volunteer.dto.VolunteerResponse;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Volunteer intake and administration.
 *
 * <p>Public applications are CAPTCHA-verified and rate limited at the filter level. Approving an
 * application creates a volunteer record in the same transaction so the two can never diverge.
 */
@Service
public class VolunteerService {

    private final VolunteerApplicationRepository applicationRepository;
    private final VolunteerRepository volunteerRepository;
    private final CaptchaService captchaService;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public VolunteerService(VolunteerApplicationRepository applicationRepository,
                            VolunteerRepository volunteerRepository, CaptchaService captchaService,
                            NotificationService notificationService, AuditService auditService) {
        this.applicationRepository = applicationRepository;
        this.volunteerRepository = volunteerRepository;
        this.captchaService = captchaService;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    // ---- public ----

    @Transactional
    public VolunteerApplicationResponse submit(VolunteerApplicationRequest request, String ip) {
        captchaService.verify(request.captchaToken(), ip);
        VolunteerApplication application = new VolunteerApplication(request.fullName().trim(),
                request.email().trim().toLowerCase(), request.phone().trim(), request.motivation().trim());
        application.setCity(trim(request.city()));
        application.setOccupation(trim(request.occupation()));
        application.setAvailability(trim(request.availability()));
        application.setAreaOfInterest(trim(request.areaOfInterest()));
        application.setSkills(trim(request.skills()));
        applicationRepository.save(application);
        notificationService.notifyPermissionHolders("MANAGE_VOLUNTEERS",
                "New volunteer application",
                application.getFullName() + " applied to volunteer.",
                "/admin/volunteers/applications");
        auditService.recordForActor(null, application.getEmail(), AuditAction.CONTENT_CREATED,
                AuditModule.VOLUNTEERS, "VolunteerApplication", application.getId(),
                "Public volunteer application received", null);
        return VolunteerApplicationResponse.from(application);
    }

    // ---- admin ----

    @Transactional(readOnly = true)
    public PageResponse<VolunteerApplicationResponse> listApplications(VolunteerApplication.Status status,
                                                                       String q, int page, int size) {
        var spec = org.springframework.data.jpa.domain.Specification.<VolunteerApplication>where((root, query, cb) -> cb.conjunction());
        if (status != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toLowerCase() + "%";
            spec = spec.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("fullName")), like),
                    cb.like(cb.lower(root.get("email")), like),
                    cb.like(cb.lower(root.get("phone")), like)));
        }
        return PageResponse.of(applicationRepository.findAll(spec,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                        Sort.by(Sort.Direction.DESC, "createdAt"))), VolunteerApplicationResponse::from);
    }

    @Transactional(readOnly = true)
    public VolunteerApplicationResponse getApplication(Long id) {
        return VolunteerApplicationResponse.from(requireApplication(id));
    }

    @Transactional
    public VolunteerApplicationResponse review(Long id, ReviewApplicationRequest request, UserPrincipal actor) {
        VolunteerApplication application = requireApplication(id);
        VolunteerApplication.Status decision = VolunteerApplication.Status.valueOf(request.decision());
        if (application.getStatus().isDecided()) {
            throw new BusinessRuleException("This application has already been "
                    + application.getStatus().name().toLowerCase() + " and can no longer be changed");
        }
        if (application.getStatus() == VolunteerApplication.Status.WITHDRAWN) {
            throw new BusinessRuleException("Withdrawn applications cannot be reviewed");
        }
        if (decision == VolunteerApplication.Status.UNDER_REVIEW) {
            application.setStatus(decision);
        } else if (decision == VolunteerApplication.Status.APPROVED) {
            if (application.getVolunteerId() != null) {
                throw new BusinessRuleException("This application has already been approved");
            }
            Volunteer volunteer = new Volunteer(application.getFullName(), application.getEmail());
            volunteer.setApplicationId(application.getId());
            volunteer.setPhone(application.getPhone());
            volunteer.setCity(application.getCity());
            volunteer.setAreaOfInterest(application.getAreaOfInterest());
            volunteer.setJoinedOn(LocalDate.now());
            volunteer.setTotalHours(BigDecimal.ZERO);
            volunteerRepository.save(volunteer);
            application.setVolunteerId(volunteer.getId());
            application.setStatus(VolunteerApplication.Status.APPROVED);
        } else {
            application.setStatus(VolunteerApplication.Status.REJECTED);
        }
        application.setReviewedBy(actor.userId());
        application.setReviewedAt(Instant.now());
        application.setReviewNotes(trim(request.notes()));
        applicationRepository.save(application);
        auditService.record(AuditAction.VOLUNTEER_APPLICATION_REVIEWED, AuditModule.VOLUNTEERS,
                "VolunteerApplication", id, "Application " + application.getStatus().name().toLowerCase()
                        + " for " + application.getFullName(),
                Map.of("decision", application.getStatus().name()));
        return VolunteerApplicationResponse.from(application);
    }

    @Transactional(readOnly = true)
    public PageResponse<VolunteerResponse> listVolunteers(Volunteer.Status status, String q, int page, int size) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Volunteer>where((root, query, cb) -> cb.isNull(root.get("deletedAt")));
        if (status != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toLowerCase() + "%";
            spec = spec.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("fullName")), like),
                    cb.like(cb.lower(root.get("email")), like),
                    cb.like(cb.lower(root.get("city")), like)));
        }
        return PageResponse.of(volunteerRepository.findAll(spec,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                        Sort.by(Sort.Direction.DESC, "joinedOn"))), VolunteerResponse::from);
    }

    @Transactional
    public VolunteerResponse updateVolunteer(Long id, VolunteerResponse.UpdateRequest request,
                                             UserPrincipal actor) {
        Volunteer volunteer = volunteerRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Volunteer", id));
        volunteer.setFullName(request.fullName().trim());
        volunteer.setEmail(request.email().trim().toLowerCase());
        volunteer.setPhone(trim(request.phone()));
        volunteer.setCity(trim(request.city()));
        volunteer.setAreaOfInterest(trim(request.areaOfInterest()));
        if (request.status() != null) {
            volunteer.setStatus(Volunteer.Status.valueOf(request.status()));
        }
        if (request.joinedOn() != null) {
            volunteer.setJoinedOn(request.joinedOn());
        }
        volunteer.setTotalHours(request.totalHours() == null ? volunteer.getTotalHours() : request.totalHours());
        volunteer.setNotes(trim(request.notes()));
        volunteerRepository.save(volunteer);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.VOLUNTEERS, "Volunteer", id,
                "Updated volunteer " + volunteer.getFullName(), null);
        return VolunteerResponse.from(volunteer);
    }

    @Transactional
    public void deleteVolunteer(Long id, UserPrincipal actor) {
        Volunteer volunteer = volunteerRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Volunteer", id));
        volunteer.setDeletedAt(Instant.now());
        volunteerRepository.save(volunteer);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.VOLUNTEERS, "Volunteer", id,
                "Deleted volunteer " + volunteer.getFullName(), null);
    }

    @Transactional(readOnly = true)
    public String exportCsv(UserPrincipal actor) {
        StringBuilder csv = new StringBuilder();
        csv.append("id,application_id,full_name,email,phone,city,area_of_interest,status,joined_on,total_hours\r\n");
        for (Volunteer volunteer : volunteerRepository.findAll(Sort.by("id"))) {
            if (volunteer.isDeleted()) {
                continue;
            }
            csv.append(volunteer.getId()).append(',')
               .append(volunteer.getApplicationId() == null ? "" : volunteer.getApplicationId()).append(',')
               .append(csvField(volunteer.getFullName())).append(',')
               .append(csvField(volunteer.getEmail())).append(',')
               .append(csvField(volunteer.getPhone())).append(',')
               .append(csvField(volunteer.getCity())).append(',')
               .append(csvField(volunteer.getAreaOfInterest())).append(',')
               .append(volunteer.getStatus().name()).append(',')
               .append(volunteer.getJoinedOn()).append(',')
               .append(volunteer.getTotalHours()).append("\r\n");
        }
        auditService.record(AuditAction.DATA_EXPORTED, AuditModule.VOLUNTEERS, "Volunteer", null,
                "Volunteer records exported", null);
        return csv.toString();
    }

    private VolunteerApplication requireApplication(Long id) {
        return applicationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Volunteer application", id));
    }

    private static String csvField(String value) {
        if (value == null) {
            return "";
        }
        String escaped = value.replace("\"", "\"\"");
        if (!escaped.isEmpty() && "=+-@\t\r".indexOf(escaped.charAt(0)) >= 0) {
            escaped = "'" + escaped;
        }
        return "\"" + escaped + "\"";
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
