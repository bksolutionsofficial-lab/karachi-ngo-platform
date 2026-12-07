package com.ngo.platform.program;

import com.ngo.platform.common.ContentQuery;
import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.program.dto.ProgramRequest;
import com.ngo.platform.program.dto.ProgramResponse;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Set;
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
@RequestMapping("/api/v1/admin/programs")
@Tag(name = "Admin — Programs", description = "Education programme management")
public class ProgramController {

    private static final Set<String> SORTABLE = Set.of("title", "sortOrder", "createdAt", "updatedAt", "publishedAt");

    private final ProgramService programService;

    public ProgramController(ProgramService programService) {
        this.programService = programService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_PROGRAM')")
    @Operation(summary = "Search programmes")
    public ResponseEntity<PageResponse<ProgramResponse>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "") String sort) {
        return ResponseEntity.ok(programService.search(
                ContentQuery.of(q, status, null, page, size, sort, SORTABLE)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_PROGRAM')")
    public ResponseEntity<ProgramResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(programService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_PROGRAM')")
    public ResponseEntity<ProgramResponse> create(@Valid @RequestBody ProgramRequest request,
                                                  @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(programService.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_PROGRAM')")
    public ResponseEntity<ProgramResponse> update(@PathVariable Long id,
                                                  @Valid @RequestBody ProgramRequest request,
                                                  @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(programService.update(id, request, actor));
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAuthority('PUBLISH_PROGRAM')")
    public ResponseEntity<ProgramResponse> publish(@PathVariable Long id,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(programService.publish(id, true, actor));
    }

    @PostMapping("/{id}/unpublish")
    @PreAuthorize("hasAuthority('PUBLISH_PROGRAM')")
    public ResponseEntity<ProgramResponse> unpublish(@PathVariable Long id,
                                                     @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(programService.publish(id, false, actor));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_PROGRAM')")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id,
                                             @AuthenticationPrincipal UserPrincipal actor) {
        programService.delete(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Programme deleted"));
    }
}
