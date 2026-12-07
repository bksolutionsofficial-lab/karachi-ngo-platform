package com.ngo.platform.news;

import com.ngo.platform.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "news_category")
public class NewsCategory extends BaseEntity {

    @Column(nullable = false, unique = true, length = 120)
    private String slug;

    @Column(nullable = false, length = 120)
    private String name;

    protected NewsCategory() {
    }

    public static NewsCategory of(String slug, String name) {
        NewsCategory category = new NewsCategory();
        category.slug = slug;
        category.name = name;
        return category;
    }

    public String getSlug() { return slug; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}
