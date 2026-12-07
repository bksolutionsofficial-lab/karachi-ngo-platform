package com.ngo.platform.cms.dto;

import com.ngo.platform.cms.NavigationItem;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

public record NavigationItemDto(
        Long id,
        @NotBlank @Pattern(regexp = "HEADER|FOOTER|FOOTER_LEGAL|QUICK_LINK") String location,
        Long parentId,
        @NotBlank @Size(max = 80) String label,
        @NotBlank @Size(max = 300) String url,
        Integer sortOrder,
        boolean visible,
        boolean openNewTab,
        List<NavigationItemDto> children) {

    public static NavigationItemDto from(NavigationItem item, List<NavigationItemDto> children) {
        return new NavigationItemDto(item.getId(), item.getLocation(), item.getParentId(), item.getLabel(),
                item.getUrl(), item.getSortOrder(), item.isVisible(), item.isOpenNewTab(), children);
    }
}
