package com.ngo.platform.gallery.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AddImageRequest(
        @NotNull Long mediaId,
        @Size(max = 300) String caption,
        Integer sortOrder) {
}
