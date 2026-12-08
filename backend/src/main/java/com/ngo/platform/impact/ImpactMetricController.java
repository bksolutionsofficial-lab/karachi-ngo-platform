package com.ngo.platform.impact;

import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.impact.dto.ImpactMetricRequest;
import com.ngo.platform.impact.dto.ImpactMetricResponse;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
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

/**
 * Admin management of the homepage impact metrics.
 *
 * <p>Uses {@code MANAGE_HOMEPAGE} rather than a new permission: these numbers are homepage
 * content, and the role that may edit the hero may edit the counters.
 */
@RestController
@RequestMapping("/api/v1/admin/impact")
@Tag(name = "Admin — Impact metrics", description = "The verified counters on the homepage")
public class ImpactMetricController {

    private final ImpactMetricService service;

    public ImpactMetricController(ImpactMetricService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('MANAGE_HOMEPAGE')")
    @Operation(summary = "List impact metrics, including unpublished ones")
    public ResponseEntity<List<ImpactMetricResponse>> list() {
        return ResponseEntity.ok(service.adminMetrics());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_HOMEPAGE')")
    @Operation(summary = "Create an impact metric")
    public ResponseEntity<ImpactMetricResponse> create(
            @Valid @RequestBody ImpactMetricRequest request,
            @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_HOMEPAGE')")
    @Operation(summary = "Update an impact metric")
    public ResponseEntity<ImpactMetricResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ImpactMetricRequest request,
            @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(service.update(id, request, actor));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_HOMEPAGE')")
    @Operation(summary = "Delete an impact metric")
    public ResponseEntity<ApiMessage> delete(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal actor) {
        service.delete(id, actor);
        return ResponseEntity.ok(new ApiMessage("Impact metric deleted"));
    }
}
