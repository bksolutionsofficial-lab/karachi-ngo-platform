package com.ngo.platform.settings.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.Map;

public record UpdateSettingsRequest(
        @NotEmpty @Size(max = 200) Map<String, String> values) {
}
