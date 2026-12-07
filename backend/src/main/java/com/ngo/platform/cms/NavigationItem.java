package com.ngo.platform.cms;

import com.ngo.platform.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "navigation_item")
public class NavigationItem extends BaseEntity {

    @Column(nullable = false, length = 20)
    private String location;

    @Column(name = "parent_id")
    private Long parentId;

    @Column(nullable = false, length = 80)
    private String label;

    @Column(nullable = false, length = 300)
    private String url;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean visible = true;

    @Column(name = "open_new_tab", nullable = false)
    private boolean openNewTab;

    protected NavigationItem() {
    }

    /** Factory used by the CMS service; the no-arg constructor stays protected for JPA. */
    public static NavigationItem create(String location, Long parentId, String label, String url,
                                        int sortOrder, boolean visible, boolean openNewTab) {
        NavigationItem item = new NavigationItem();
        item.location = location;
        item.parentId = parentId;
        item.label = label;
        item.url = url;
        item.sortOrder = sortOrder;
        item.visible = visible;
        item.openNewTab = openNewTab;
        return item;
    }

    public String getLocation() {
        return location;
    }

    public Long getParentId() {
        return parentId;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public boolean isVisible() {
        return visible;
    }

    public void setVisible(boolean visible) {
        this.visible = visible;
    }

    public boolean isOpenNewTab() {
        return openNewTab;
    }

    public void setOpenNewTab(boolean openNewTab) {
        this.openNewTab = openNewTab;
    }
}
