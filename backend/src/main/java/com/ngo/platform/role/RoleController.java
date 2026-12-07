package com.ngo.platform.role;

import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.role.dto.RoleRequest;
import com.ngo.platform.role.dto.RoleResponse;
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
@RequestMapping("/api/v1/admin/roles")
@Tag(name = "Admin — Roles", description = "Role management and permission assignment")
public class RoleController {

    private final RoleService roleService;

    public RoleController(RoleService roleService) {
        this.roleService = roleService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_ROLE')")
    @Operation(summary = "List roles with their permission sets")
    public ResponseEntity<List<RoleResponse>> list() {
        return ResponseEntity.ok(roleService.list());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_ROLE')")
    @Operation(summary = "Read a role")
    public ResponseEntity<RoleResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(roleService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_ROLES')")
    @Operation(summary = "Create a custom role")
    public ResponseEntity<RoleResponse> create(@Valid @RequestBody RoleRequest request,
                                               @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(roleService.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_ROLES')")
    @Operation(summary = "Update a role and its permissions")
    public ResponseEntity<RoleResponse> update(@PathVariable Long id, @Valid @RequestBody RoleRequest request,
                                               @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(roleService.update(id, request, actor));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_ROLES')")
    @Operation(summary = "Delete a custom role")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id,
                                             @AuthenticationPrincipal UserPrincipal actor) {
        roleService.delete(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Role deleted"));
    }
}
