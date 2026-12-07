package com.ngo.platform.permission.dto;

import com.ngo.platform.permission.Permission;

public record PermissionResponse(Long id, String code, String name, String description, String module) {
    public static PermissionResponse from(Permission permission) {
        return new PermissionResponse(permission.getId(), permission.getCode(), permission.getName(),
                permission.getDescription(), permission.getModule());
    }
}
