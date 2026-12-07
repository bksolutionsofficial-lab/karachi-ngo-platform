package com.ngo.platform.project;

import com.ngo.platform.common.ContentQuery;
import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.project.dto.ProjectCategoryResponse;
import com.ngo.platform.project.dto.ProjectRequest;
import com.ngo.platform.project.dto.ProjectResponse;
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
@RequestMapping("/api/v1/admin/projects")
@Tag(name = "Admin — Projects", description = "Project management")
public class ProjectController {

    private static final Set<String> SORTABLE = Set.of("title", "createdAt", "updatedAt", "startDate", "status");

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_PROJECT')")
    public ResponseEntity<PageResponse<ProjectResponse>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "") String sort) {
        return ResponseEntity.ok(projectService.search(
                ContentQuery.of(q, status, category, page, size, sort, SORTABLE)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_PROJECT')")
    public ResponseEntity<ProjectResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(projectService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_PROJECT')")
    public ResponseEntity<ProjectResponse> create(@Valid @RequestBody ProjectRequest request,
                                                  @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(projectService.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_PROJECT')")
    public ResponseEntity<ProjectResponse> update(@PathVariable Long id,
                                                  @Valid @RequestBody ProjectRequest request,
                                                  @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(projectService.update(id, request, actor));
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAuthority('PUBLISH_PROJECT')")
    public ResponseEntity<ProjectResponse> publish(@PathVariable Long id,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(projectService.publish(id, true, actor));
    }

    @PostMapping("/{id}/unpublish")
    @PreAuthorize("hasAuthority('PUBLISH_PROJECT')")
    public ResponseEntity<ProjectResponse> unpublish(@PathVariable Long id,
                                                     @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(projectService.publish(id, false, actor));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_PROJECT')")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id,
                                             @AuthenticationPrincipal UserPrincipal actor) {
        projectService.delete(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Project deleted"));
    }

    @GetMapping("/categories")
    @PreAuthorize("hasAuthority('VIEW_PROJECT')")
    @Operation(summary = "Project categories")
    public ResponseEntity<List<ProjectCategoryResponse>> categories() {
        return ResponseEntity.ok(projectService.categories());
    }

    @PostMapping("/categories")
    @PreAuthorize("hasAuthority('MANAGE_PROJECT')")
    @Operation(summary = "Create a project category")
    public ResponseEntity<ProjectCategoryResponse> createCategory(@RequestParam String name) {
        return ResponseEntity.ok(projectService.createCategory(name));
    }
}
