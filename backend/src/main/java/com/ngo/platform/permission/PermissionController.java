package com.ngo.platform.permission;

import com.ngo.platform.permission.dto.PermissionRequest;
import com.ngo.platform.permission.dto.PermissionResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/permissions")
@Tag(name = "Admin — Permissions", description = "Permission catalogue")
public class PermissionController {

    private final PermissionService permissionService;

    public PermissionController(PermissionService permissionService) {
        this.permissionService = permissionService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_ROLE')")
    @Operation(summary = "List every permission")
    public ResponseEntity<List<PermissionResponse>> list() {
        return ResponseEntity.ok(permissionService.list());
    }

    @GetMapping("/grouped")
    @PreAuthorize("hasAuthority('VIEW_ROLE')")
    @Operation(summary = "Permissions grouped by module")
    public ResponseEntity<Map<String, List<PermissionResponse>>> grouped() {
        return ResponseEntity.ok(permissionService.grouped());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_PERMISSIONS')")
    @Operation(summary = "Create a permission")
    public ResponseEntity<PermissionResponse> create(@Valid @RequestBody PermissionRequest request) {
        return ResponseEntity.ok(permissionService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_PERMISSIONS')")
    @Operation(summary = "Update a permission's label or description")
    public ResponseEntity<PermissionResponse> update(@PathVariable Long id,
                                                     @Valid @RequestBody PermissionRequest request) {
        return ResponseEntity.ok(permissionService.update(id, request));
    }
}
