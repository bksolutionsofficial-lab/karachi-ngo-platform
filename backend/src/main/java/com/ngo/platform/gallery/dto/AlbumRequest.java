package com.ngo.platform.gallery.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AlbumRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 500) String description,
        Long coverImageId,
        Integer sortOrder) {
}
