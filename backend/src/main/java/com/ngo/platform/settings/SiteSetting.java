package com.ngo.platform.settings;

import com.ngo.platform.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "site_setting")
public class SiteSetting extends BaseEntity {

    @Column(name = "setting_key", nullable = false, unique = true, length = 80)
    private String settingKey;

    @Column(name = "setting_value", columnDefinition = "text")
    private String settingValue;

    @Column(name = "value_type", nullable = false, length = 20)
    private String valueType = "TEXT";

    @Column(name = "setting_group", nullable = false, length = 30)
    private String settingGroup = "GENERAL";

    @Column(nullable = false, length = 160)
    private String label;

    @Column(length = 500)
    private String description;

    @Column(name = "is_public", nullable = false)
    private boolean publicValue;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "updated_by")
    private Long updatedBy;

    protected SiteSetting() {
    }

    public String getSettingKey() {
        return settingKey;
    }

    public String getSettingValue() {
        return settingValue;
    }

    public void setSettingValue(String settingValue) {
        this.settingValue = settingValue;
    }

    public String getValueType() {
        return valueType;
    }

    public String getSettingGroup() {
        return settingGroup;
    }

    public String getLabel() {
        return label;
    }

    public String getDescription() {
        return description;
    }

    public boolean isPublicValue() {
        return publicValue;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public Long getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(Long updatedBy) {
        this.updatedBy = updatedBy;
    }
}
