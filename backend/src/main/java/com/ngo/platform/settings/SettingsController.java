package com.ngo.platform.settings;

import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.security.UserPrincipal;
import com.ngo.platform.settings.dto.SettingResponse;
import com.ngo.platform.settings.dto.UpdateSettingsRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Settings", description = "Website settings and branded configuration")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    /** Public, unauthenticated projection: only keys flagged is_public. */
    @GetMapping("/api/v1/public/settings")
    @Operation(summary = "Public website settings", description = "Branding, contact, social and SEO values "
            + "that are safe to render on the public site.")
    public ResponseEntity<Map<String, String>> publicSettings() {
        Map<String, String> values = settingsService.publicSettings().stream()
                .collect(Collectors.toMap(SettingResponse::key, s -> s.value() == null ? "" : s.value(),
                        (a, b) -> b, LinkedHashMap::new));
        return ResponseEntity.ok(values);
    }

    @GetMapping("/api/v1/admin/settings")
    @PreAuthorize("hasAuthority('VIEW_SETTINGS')")
    @Operation(summary = "All settings with metadata for the admin form")
    public ResponseEntity<List<SettingResponse>> adminSettings() {
        return ResponseEntity.ok(settingsService.allSettings());
    }

    @PutMapping("/api/v1/admin/settings")
    @PreAuthorize("hasAuthority('MANAGE_SETTINGS')")
    @Operation(summary = "Update settings", description = "Unknown keys are ignored; values are sanitised "
            + "according to their declared type.")
    public ResponseEntity<List<SettingResponse>> update(@Valid @RequestBody UpdateSettingsRequest request,
                                                        @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(settingsService.update(request, actor.userId()));
    }

    @PutMapping("/api/v1/admin/settings/security")
    @PreAuthorize("hasAuthority('MANAGE_SECURITY_SETTINGS')")
    @Operation(summary = "Update security policy settings")
    public ResponseEntity<ApiMessage> updateSecurity(@Valid @RequestBody UpdateSettingsRequest request,
                                                     @AuthenticationPrincipal UserPrincipal actor) {
        List<SettingResponse> before = settingsService.allSettings();
        var securityKeys = before.stream()
                .filter(s -> "SECURITY".equals(s.group()))
                .map(SettingResponse::key)
                .collect(Collectors.toSet());
        Map<String, String> filtered = request.values().entrySet().stream()
                .filter(entry -> securityKeys.contains(entry.getKey()))
                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
        settingsService.update(new UpdateSettingsRequest(filtered), actor.userId());
        return ResponseEntity.ok(ApiMessage.of("Security settings updated"));
    }
}
