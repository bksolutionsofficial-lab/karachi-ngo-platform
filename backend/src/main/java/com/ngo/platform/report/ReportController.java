package com.ngo.platform.report;

import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.report.dto.ReportRequest;
import com.ngo.platform.report.dto.ReportResponse;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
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
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/reports")
@Tag(name = "Admin — Reports", description = "Annual reports and transparency documents")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_REPORT')")
    public ResponseEntity<List<ReportResponse>> list() {
        return ResponseEntity.ok(reportService.adminList());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_REPORT')")
    public ResponseEntity<ReportResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(reportService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_REPORT')")
    public ResponseEntity<ReportResponse> create(@Valid @RequestBody ReportRequest request,
                                                 @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(reportService.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_REPORT')")
    public ResponseEntity<ReportResponse> update(@PathVariable Long id,
                                                 @Valid @RequestBody ReportRequest request,
                                                 @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(reportService.update(id, request, actor));
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAuthority('PUBLISH_REPORT')")
    public ResponseEntity<ReportResponse> publish(@PathVariable Long id,
                                                  @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(reportService.publish(id, true, actor));
    }

    @PostMapping("/{id}/unpublish")
    @PreAuthorize("hasAuthority('PUBLISH_REPORT')")
    public ResponseEntity<ReportResponse> unpublish(@PathVariable Long id,
                                                    @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(reportService.publish(id, false, actor));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_REPORT')")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id,
                                             @AuthenticationPrincipal UserPrincipal actor) {
        reportService.delete(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Report deleted"));
    }
}
