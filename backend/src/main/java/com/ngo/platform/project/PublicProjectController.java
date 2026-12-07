package com.ngo.platform.project;

import com.ngo.platform.project.dto.ProjectCategoryResponse;
import com.ngo.platform.project.dto.ProjectResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/projects")
@Tag(name = "Public — Projects")
public class PublicProjectController {

    private final ProjectService projectService;

    public PublicProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    @Operation(summary = "Published projects, optionally filtered by category")
    public ResponseEntity<List<ProjectResponse>> list(@RequestParam(required = false) Long categoryId) {
        return ResponseEntity.ok(projectService.publicList(categoryId));
    }

    @GetMapping("/{slug}")
    @Operation(summary = "A published project by slug")
    public ResponseEntity<ProjectResponse> detail(@PathVariable String slug) {
        return ResponseEntity.ok(projectService.publicDetail(slug));
    }

    @GetMapping("/categories")
    @Operation(summary = "Project categories")
    public ResponseEntity<List<ProjectCategoryResponse>> categories() {
        return ResponseEntity.ok(projectService.categories());
    }
}
