package com.ngo.platform.program.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProgramRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 500) String shortDescription,
        String descriptionHtml,
        @Size(max = 60) String icon,
        Long coverImageId,
        boolean featured,
        Integer sortOrder,
        @Size(max = 200) String seoTitle,
        @Size(max = 320) String seoDescription) {
}
