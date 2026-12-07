package com.ngo.platform.media.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateMediaRequest(
        @Size(max = 255) String altText,
        @Size(max = 500) String caption,
        @Size(max = 60) String category,
        @Pattern(regexp = "PUBLIC|PRIVATE") String visibility) {
}
