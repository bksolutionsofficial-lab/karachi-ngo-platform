package com.ngo.platform.settings.dto;

import com.ngo.platform.settings.SiteSetting;

public record SettingResponse(
        Long id,
        String key,
        String value,
        String type,
        String group,
        String label,
        String description,
        boolean publicValue,
        int sortOrder) {

    public static SettingResponse from(SiteSetting setting) {
        return new SettingResponse(setting.getId(), setting.getSettingKey(), setting.getSettingValue(),
                setting.getValueType(), setting.getSettingGroup(), setting.getLabel(),
                setting.getDescription(), setting.isPublicValue(), setting.getSortOrder());
    }
}
