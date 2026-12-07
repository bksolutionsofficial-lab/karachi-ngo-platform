package com.ngo.platform.volunteer;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.security.UserPrincipal;
import com.ngo.platform.volunteer.dto.ReviewApplicationRequest;
import com.ngo.platform.volunteer.dto.VolunteerApplicationRequest;
import com.ngo.platform.volunteer.dto.VolunteerApplicationResponse;
import com.ngo.platform.volunteer.dto.VolunteerResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Volunteers", description = "Public volunteer applications and admin review")
public class VolunteerController {

    private final VolunteerService volunteerService;

    public VolunteerController(VolunteerService volunteerService) {
        this.volunteerService = volunteerService;
    }

    // ---- public ----

    @PostMapping("/public/volunteer-applications")
    @Operation(summary = "Submit a volunteer application", description = "CAPTCHA-verified and rate limited.")
    public ResponseEntity<ApiMessage> apply(@Valid @RequestBody VolunteerApplicationRequest request,
                                            HttpServletRequest httpRequest) {
        volunteerService.submit(request, AuditService.clientIp(httpRequest));
        return ResponseEntity.ok(ApiMessage.of("Thank you. Your application has been received."));
    }

    // ---- admin administration ----

    @GetMapping("/admin/volunteers/applications")
    @PreAuthorize("hasAuthority('VIEW_VOLUNTEER')")
    @Operation(summary = "List volunteer applications")
    public ResponseEntity<PageResponse<VolunteerApplicationResponse>> listApplications(
            @RequestParam(required = false) VolunteerApplication.Status status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(volunteerService.listApplications(status, q, page, size));
    }

    @GetMapping("/admin/volunteers/applications/{id}")
    @PreAuthorize("hasAuthority('VIEW_VOLUNTEER')")
    public ResponseEntity<VolunteerApplicationResponse> getApplication(@PathVariable Long id) {
        return ResponseEntity.ok(volunteerService.getApplication(id));
    }

    @PostMapping("/admin/volunteers/applications/{id}/review")
    @PreAuthorize("hasAuthority('APPROVE_VOLUNTEER')")
    @Operation(summary = "Approve, reject or mark an application under review")
    public ResponseEntity<VolunteerApplicationResponse> review(@PathVariable Long id,
                                                              @Valid @RequestBody ReviewApplicationRequest request,
                                                              @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(volunteerService.review(id, request, actor));
    }

    @GetMapping("/admin/volunteers")
    @PreAuthorize("hasAuthority('VIEW_VOLUNTEER')")
    @Operation(summary = "List volunteers")
    public ResponseEntity<PageResponse<VolunteerResponse>> listVolunteers(
            @RequestParam(required = false) Volunteer.Status status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(volunteerService.listVolunteers(status, q, page, size));
    }

    @PutMapping("/admin/volunteers/{id}")
    @PreAuthorize("hasAuthority('MANAGE_VOLUNTEERS')")
    public ResponseEntity<VolunteerResponse> updateVolunteer(@PathVariable Long id,
                                                             @Valid @RequestBody VolunteerResponse.UpdateRequest request,
                                                             @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(volunteerService.updateVolunteer(id, request, actor));
    }

    @DeleteMapping("/admin/volunteers/{id}")
    @PreAuthorize("hasAuthority('MANAGE_VOLUNTEERS')")
    public ResponseEntity<ApiMessage> deleteVolunteer(@PathVariable Long id,
                                                      @AuthenticationPrincipal UserPrincipal actor) {
        volunteerService.deleteVolunteer(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Volunteer removed"));
    }

    @GetMapping("/admin/volunteers/export")
    @PreAuthorize("hasAuthority('EXPORT_VOLUNTEERS')")
    @Operation(summary = "Export volunteers to CSV")
    public ResponseEntity<String> export(@AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv;charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"volunteers.csv\"")
                .body(volunteerService.exportCsv(actor));
    }
}
