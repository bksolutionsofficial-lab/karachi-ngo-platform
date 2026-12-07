package com.ngo.platform.settings;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.settings.dto.SettingResponse;
import com.ngo.platform.settings.dto.UpdateSettingsRequest;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Typed access to the {@code site_setting} key/value store.
 *
 * <p>Reads are cached; writes evict the cache. Values are always parsed defensively: a malformed
 * stored number or boolean falls back to the supplied default rather than failing a request.
 */
@Service
public class SettingsService {

    private final SiteSettingRepository repository;
    private final AuditService auditService;

    public SettingsService(SiteSettingRepository repository, AuditService auditService) {
        this.repository = repository;
        this.auditService = auditService;
    }

    @Cacheable(cacheNames = "settings", key = "'all'")
    @Transactional(readOnly = true)
    public Map<String, String> allValues() {
        return repository.findAll().stream()
                .collect(Collectors.toMap(SiteSetting::getSettingKey,
                        s -> s.getSettingValue() == null ? "" : s.getSettingValue(),
                        (a, b) -> b, LinkedHashMap::new));
    }

    @Transactional(readOnly = true)
    public String getString(String key, String defaultValue) {
        String value = allValues().get(key);
        return value == null || value.isBlank() ? defaultValue : value;
    }

    public boolean getBoolean(String key, boolean defaultValue) {
        String value = allValues().get(key);
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        return Boolean.parseBoolean(value.trim());
    }

    public int getInt(String key, int defaultValue) {
        String value = allValues().get(key);
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        try {
            return Integer.parseInt(value.trim());
        } catch (NumberFormatException ex) {
            return defaultValue;
        }
    }

    @Transactional(readOnly = true)
    public List<SettingResponse> publicSettings() {
        return repository.findByPublicValueTrueOrderBySettingGroupAscSortOrderAsc().stream()
                .map(SettingResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SettingResponse> allSettings() {
        return repository.findAllByOrderBySettingGroupAscSortOrderAsc().stream()
                .map(SettingResponse::from)
                .toList();
    }

    @CacheEvict(cacheNames = "settings", allEntries = true)
    @Transactional
    public List<SettingResponse> update(UpdateSettingsRequest request, Long actorId) {
        Map<String, SiteSetting> existing = repository.findAll().stream()
                .collect(Collectors.toMap(SiteSetting::getSettingKey, s -> s));
        List<String> changed = new java.util.ArrayList<>();
        request.values().forEach((key, value) -> {
            SiteSetting setting = existing.get(key);
            if (setting == null) {
                // Unknown keys are ignored rather than created implicitly.
                return;
            }
            String sanitised = sanitise(setting.getValueType(), value);
            if (!java.util.Objects.equals(sanitised, setting.getSettingValue())) {
                setting.setSettingValue(sanitised);
                setting.setUpdatedBy(actorId);
                repository.save(setting);
                changed.add(key);
            }
        });
        if (!changed.isEmpty()) {
            auditService.record(AuditAction.SETTINGS_UPDATED, AuditModule.SETTINGS, "SiteSetting", null,
                    "Updated " + changed.size() + " setting(s)", Map.of("keys", changed));
        }
        return allSettings();
    }

    private String sanitise(String type, String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return switch (type) {
            case "BOOLEAN" -> Boolean.parseBoolean(trimmed) ? "true" : "false";
            case "NUMBER" -> trimmed.replaceAll("[^0-9-]", "");
            case "URL", "EMAIL" -> trimmed.isEmpty() ? "" : trimmed;
            case "COLOR" -> trimmed.matches("^#[0-9a-fA-F]{3,8}$") ? trimmed : "";
            default -> trimmed;
        };
    }
}
