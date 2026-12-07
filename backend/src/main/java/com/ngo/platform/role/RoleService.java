package com.ngo.platform.role;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ConflictException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.exception.ApiErrorCode;
import com.ngo.platform.permission.Permission;
import com.ngo.platform.permission.PermissionRepository;
import com.ngo.platform.role.dto.RoleRequest;
import com.ngo.platform.role.dto.RoleResponse;
import com.ngo.platform.security.UserPrincipal;
import com.ngo.platform.user.User;
import com.ngo.platform.user.UserRepository;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RoleService {

    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public RoleService(RoleRepository roleRepository, PermissionRepository permissionRepository,
                       UserRepository userRepository, AuditService auditService) {
        this.roleRepository = roleRepository;
        this.permissionRepository = permissionRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<RoleResponse> list() {
        return roleRepository.findAllByOrderBySystemRoleDescNameAsc().stream()
                .map(role -> RoleResponse.from(role, countUsers(role)))
                .toList();
    }

    @Transactional(readOnly = true)
    public RoleResponse get(Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role", id));
        return RoleResponse.from(role, countUsers(role));
    }

    @Transactional
    public RoleResponse create(RoleRequest request, UserPrincipal actor) {
        if (roleRepository.existsByCode(request.code())) {
            throw new ConflictException("A role with this code already exists");
        }
        Set<Permission> permissions = resolvePermissions(request.permissionCodes());
        assertCanGrant(actor, permissionCodes(permissions));
        Role role = new Role(request.code(), request.name().trim(), trim(request.description()), false);
        role.setPermissions(permissions);
        roleRepository.save(role);
        auditService.record(AuditAction.ROLE_CREATED, AuditModule.ROLES, "Role", role.getId(),
                "Created role " + role.getCode(), Map.of("permissions", role.permissionCodes()));
        return RoleResponse.from(role, 0);
    }

    @Transactional
    public RoleResponse update(Long id, RoleRequest request, UserPrincipal actor) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role", id));
        if (role.isSystemRole() && !role.getCode().equals(request.code())) {
            throw new BusinessRuleException("The code of a system role cannot be changed");
        }
        if (role.getCode().equals("SUPER_ADMIN") && !request.permissionCodes().contains("MANAGE_SECURITY_SETTINGS")) {
            throw new BusinessRuleException("The super administrator role must retain security management");
        }
        Set<Permission> permissions = resolvePermissions(request.permissionCodes());
        assertCanGrant(actor, permissionCodes(permissions));
        Set<String> before = role.permissionCodes();
        role.setName(request.name().trim());
        role.setDescription(trim(request.description()));
        role.setPermissions(permissions);
        roleRepository.save(role);
        auditService.record(AuditAction.ROLE_UPDATED, AuditModule.ROLES, "Role", role.getId(),
                "Updated role " + role.getCode(), Map.of("before", before, "after", role.permissionCodes()));
        return RoleResponse.from(role, countUsers(role));
    }

    @Transactional
    public void delete(Long id, UserPrincipal actor) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role", id));
        if (role.isSystemRole()) {
            throw new BusinessRuleException("System roles cannot be deleted");
        }
        if (countUsers(role) > 0) {
            throw new BusinessRuleException("Reassign the users holding this role before deleting it");
        }
        assertCanGrant(actor, role.permissionCodes());
        roleRepository.delete(role);
        auditService.record(AuditAction.ROLE_DELETED, AuditModule.ROLES, "Role", id,
                "Deleted role " + role.getCode(), null);
    }

    /**
     * Actor may only assign permissions they themselves hold. Prevents an ADMIN from minting a
     * role that carries MANAGE_SECURITY_SETTINGS and then assigning it to themselves.
     */
    private void assertCanGrant(UserPrincipal actor, Set<String> permissionCodes) {
        if (!actor.permissions().containsAll(permissionCodes)) {
            auditService.record("PRIVILEGE_ESCALATION_BLOCKED", AuditModule.ROLES, "Permission", null,
                    "Blocked attempt to grant permissions beyond actor authority", null);
            throw new BusinessRuleException(ApiErrorCode.PRIVILEGE_ESCALATION,
                    "You cannot grant permissions you do not hold");
        }
    }

    private Set<Permission> resolvePermissions(Set<String> codes) {
        if (codes == null || codes.isEmpty()) {
            throw new BusinessRuleException("A role must have at least one permission");
        }
        List<Permission> found = permissionRepository.findAllByCodeIn(codes);
        if (found.size() != codes.size()) {
            Set<String> missing = new HashSet<>(codes);
            found.forEach(p -> missing.remove(p.getCode()));
            throw new BusinessRuleException("Unknown permissions: " + missing);
        }
        return new HashSet<>(found);
    }

    private static Set<String> permissionCodes(Set<Permission> permissions) {
        return permissions.stream().map(Permission::getCode).collect(Collectors.toSet());
    }

    private long countUsers(Role role) {
        return userRepository.findAllByRoleCode(role.getCode()).stream().filter(u -> !u.isDeleted()).count();
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
