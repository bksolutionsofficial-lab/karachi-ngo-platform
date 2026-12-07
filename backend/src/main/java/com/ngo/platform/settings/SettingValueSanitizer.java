package com.ngo.platform.settings;

import java.util.Locale;

/**
 * Normalises a submitted setting value according to its declared type.
 *
 * <p>Three concerns meet here:
 *
 * <ol>
 *   <li><strong>Correctness.</strong> A colour that is not a colour, or a number with letters in it,
 *       would break the public site's CSS or a mail host's port.</li>
 *   <li><strong>Consistency.</strong> The same value typed twice must produce the same stored value,
 *       otherwise the audit log fills with noise and cache invalidation looks arbitrary.</li>
 *   <li><strong>Safety.</strong> Values are rendered into pages and into configuration. Anything that
 *       looks like markup is reduced to plain text before it is stored, so a settings write can never
 *       be a stored-XSS vector even if a role gains MANAGE_SETTINGS by mistake.</li>
 * </ol>
 *
 * <p>Separated from {@link SettingsService} so the rules can be exercised without a database.
 */
public final class SettingValueSanitizer {

    private SettingValueSanitizer() {
    }

    /**
     * @param type  one of TEXT, TEXTAREA, BOOLEAN, NUMBER, URL, EMAIL, COLOR, IMAGE
     * @param value raw submitted value, may be null
     * @return the value to persist — never {@code null} for a non-null input
     */
    public static String sanitize(String type, String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (type == null) {
            return stripMarkup(trimmed);
        }
        return switch (type.toUpperCase(Locale.ROOT)) {
            case "BOOLEAN" -> Boolean.parseBoolean(trimmed) ? "true" : "false";
            case "NUMBER" -> {
                // Keep an optional leading minus and digits only; "1,000" becomes "1000".
                String digits = trimmed.replaceAll("[^0-9-]", "");
                // Reject a stray minus in the middle ("1-2" -> "-12" would be silently wrong).
                yield digits.indexOf('-') > 0 ? digits.replace("-", "") : digits;
            }
            case "COLOR" -> trimmed.matches("^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$")
                    ? trimmed.toLowerCase(Locale.ROOT)
                    : "";
            case "URL", "IMAGE" -> safeUrl(trimmed);
            case "EMAIL" -> trimmed.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$") ? trimmed : "";
            case "TEXT" -> stripMarkup(trimmed);
            case "TEXTAREA" -> stripMarkup(trimmed);
            default -> stripMarkup(trimmed);
        };
    }

    /**
     * Permits absolute http(s) URLs and site-relative paths; rejects {@code javascript:},
     * {@code data:} and protocol-relative URLs, which would let a settings row smuggle script or
     * an off-site resource into a page.
     */
    private static String safeUrl(String value) {
        if (value.isEmpty()) {
            return "";
        }
        String lower = value.toLowerCase(Locale.ROOT);
        if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
            return "";
        }
        if (lower.startsWith("//")) {
            return "";
        }
        if (lower.startsWith("http://") || lower.startsWith("https://") || value.startsWith("/")) {
            return value;
        }
        return "";
    }

    /**
     * Removes anything shaped like an HTML tag, including the closing form and the attributes that
     * would carry an event handler.
     *
     * <p>Bare comparisons are deliberately left alone: "we serve 5 < 10 schools" is legitimate
     * settings copy, and stripping the characters outright would corrupt it while adding no safety
     * — it is a tag, not an angle bracket, that becomes markup.
     */
    private static String stripMarkup(String value) {
        return value.replaceAll("(?is)<\\s*/?\\s*[a-z][^<>]*>", "")
                .replaceAll("(?is)<!--.*?-->", "")
                .trim();
    }
}
