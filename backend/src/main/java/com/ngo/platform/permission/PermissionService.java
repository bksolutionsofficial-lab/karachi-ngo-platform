package com.ngo.platform.permission;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.exception.ConflictException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.permission.dto.PermissionRequest;
import com.ngo.platform.permission.dto.PermissionResponse;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PermissionService {

    private final PermissionRepository repository;
    private final AuditService auditService;

    public PermissionService(PermissionRepository repository, AuditService auditService) {
        this.repository = repository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<PermissionResponse> list() {
        return repository.findAllByOrderByModuleAscCodeAsc().stream().map(PermissionResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, List<PermissionResponse>> grouped() {
        return repository.findAllByOrderByModuleAscCodeAsc().stream()
                .map(PermissionResponse::from)
                .collect(Collectors.groupingBy(PermissionResponse::module, LinkedHashMap::new, Collectors.toList()));
    }

    @Transactional
    public PermissionResponse create(PermissionRequest request) {
        if (repository.existsByCode(request.code())) {
            throw new ConflictException("A permission with this code already exists");
        }
        Permission permission = new Permission(request.code(), request.name(), request.description(),
                request.module());
        repository.save(permission);
        auditService.record(AuditAction.PERMISSION_CREATED, AuditModule.ROLES, "Permission", permission.getId(),
                "Created permission " + permission.getCode(), null);
        return PermissionResponse.from(permission);
    }

    @Transactional
    public PermissionResponse update(Long id, PermissionRequest request) {
        Permission permission = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Permission", id));
        permission.setName(request.name());
        permission.setDescription(request.description());
        repository.save(permission);
        auditService.record(AuditAction.PERMISSION_UPDATED, AuditModule.ROLES, "Permission", permission.getId(),
                "Updated permission " + permission.getCode(), null);
        return PermissionResponse.from(permission);
    }
}
