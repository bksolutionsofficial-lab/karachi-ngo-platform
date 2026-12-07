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
        // Bound the input before any regex runs. "[^a-z0-9]+" and the trailing trim are
        // linear, but an unbounded attacker-supplied string still costs time proportional to
        // its length on every keystroke that re-derives a slug, so cap it first.
        String bounded = input.length() > 500 ? input.substring(0, 500) : input;
        String normalised = Normalizer.normalize(bounded, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-");
        // Manual trim: avoids a second regex over a string that may be mostly dashes.
        int start = 0;
        int end = normalised.length();
        while (start < end && normalised.charAt(start) == '-') {
            start++;
        }
        while (end > start && normalised.charAt(end - 1) == '-') {
            end--;
        }
        normalised = normalised.substring(start, end);
        return normalised.isEmpty() ? "item" : normalised.substring(0, Math.min(normalised.length(), 150));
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
