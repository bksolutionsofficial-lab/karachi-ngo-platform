package com.ngo.platform.project;

import com.ngo.platform.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "project_category")
public class ProjectCategory extends BaseEntity {

    @Column(nullable = false, unique = true, length = 120)
    private String slug;

    @Column(nullable = false, length = 120)
    private String name;

    protected ProjectCategory() {
    }

    public static ProjectCategory of(String slug, String name) {
        ProjectCategory category = new ProjectCategory();
        category.slug = slug;
        category.name = name;
        return category;
    }

    public String getSlug() { return slug; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}
