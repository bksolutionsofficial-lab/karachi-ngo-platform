package com.ngo.platform.role.dto;

import com.ngo.platform.role.Role;
import java.util.List;
import java.util.Set;

public record RoleResponse(
        Long id,
        String code,
        String name,
        String description,
        boolean systemRole,
        long userCount,
        Set<String> permissions) {

    public static RoleResponse from(Role role, long userCount) {
        return new RoleResponse(role.getId(), role.getCode(), role.getName(), role.getDescription(),
                role.isSystemRole(), userCount, role.permissionCodes());
    }

    public record Ref(Long id, String code, String name) {
        public static Ref from(Role role) {
            return new Ref(role.getId(), role.getCode(), role.getName());
        }
    }

    public static List<Ref> refs(java.util.Collection<Role> roles) {
        return roles.stream().map(Ref::from).toList();
    }
}
