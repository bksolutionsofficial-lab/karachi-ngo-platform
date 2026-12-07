package com.ngo.platform.common;

import java.text.Normalizer;
import java.util.Locale;

/** URL slug generation. Slugs are always server-derived; clients may not inject arbitrary values. */
public final class SlugUtil {

    private SlugUtil() {
    }

    public static String slugify(String input) {
        if (input == null || input.isBlank()) {
            return "item";
        }
        String normalised = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        return normalised.isBlank() ? "item" : normalised.substring(0, Math.min(normalised.length(), 150));
    }

    /** Ensures uniqueness by appending -2, -3, ... when the base already exists. */
    public static String unique(String base, java.util.function.Predicate<String> exists) {
        String candidate = base;
        int suffix = 1;
        while (exists.test(candidate)) {
            suffix++;
            candidate = base + "-" + suffix;
        }
        return candidate;
    }
}
