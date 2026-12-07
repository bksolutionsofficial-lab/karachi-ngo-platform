package com.ngo.platform.media;

import com.ngo.platform.exception.BadRequestException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;

/**
 * Content-sniffing upload validation.
 *
 * <p>The browser-supplied {@code Content-Type} and the filename extension are both untrusted. The
 * declared type is only used to pick a candidate, then the first bytes of the payload must match
 * the signature of an allowed format. Files whose signature does not match are rejected, which
 * defeats "polyglot" uploads such as {@code logo.png} containing HTML or a PHP payload.
 */
public final class FileTypeDetector {

    /** Allowlisted image formats: content type → extension. */
    private static final Map<String, String> IMAGE_TYPES = Map.of(
            "image/png", "png",
            "image/jpeg", "jpg",
            "image/webp", "webp",
            "image/gif", "gif",
            "image/svg+xml", "svg");

    /** Allowlisted document formats for reports and policies. */
    private static final Map<String, String> DOCUMENT_TYPES = Map.of(
            "application/pdf", "pdf",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx");

    private static final Set<String> ALLOWED = java.util.stream.Stream
            .concat(IMAGE_TYPES.keySet().stream(), DOCUMENT_TYPES.keySet().stream())
            .collect(java.util.stream.Collectors.toUnmodifiableSet());

    private FileTypeDetector() {
    }

    public record Detected(String contentType, String extension, boolean image) {
    }

    /**
     * @param declaredContentType value reported by the client (untrusted, used only as a hint)
     * @param filename            original filename (untrusted, extension ignored except for SVG)
     * @param header              first N bytes of the payload
     */
    public static Detected detect(String declaredContentType, String filename, byte[] header) {
        String sniffed = sniff(header, filename);
        if (sniffed == null) {
            throw new BadRequestException("Unsupported or unrecognised file type");
        }
        if (!ALLOWED.contains(sniffed)) {
            throw new BadRequestException("File type is not allowed");
        }
        // If the client declared a type, it must be compatible with the sniffed type.
        if (declaredContentType != null && !declaredContentType.isBlank()
                && !declaredContentType.equalsIgnoreCase("application/octet-stream")
                && !declaredContentType.equalsIgnoreCase(sniffed)) {
            throw new BadRequestException("Declared file type does not match the file content");
        }
        String extension = IMAGE_TYPES.containsKey(sniffed)
                ? IMAGE_TYPES.get(sniffed) : DOCUMENT_TYPES.get(sniffed);
        return new Detected(sniffed, extension, IMAGE_TYPES.containsKey(sniffed));
    }

    private static String sniff(byte[] header, String filename) {
        if (header == null || header.length < 4) {
            return null;
        }
        if (startsWith(header, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) {
            return "image/png";
        }
        if (startsWith(header, 0xFF, 0xD8, 0xFF)) {
            return "image/jpeg";
        }
        if (startsWith(header, 0x47, 0x49, 0x46, 0x38)) {
            return "image/gif";
        }
        if (header.length >= 12 && startsWith(header, 0x52, 0x49, 0x46, 0x46)
                && header[8] == 'W' && header[9] == 'E' && header[10] == 'B' && header[11] == 'P') {
            return "image/webp";
        }
        if (startsWith(header, 0x25, 0x50, 0x44, 0x46)) {
            return "application/pdf";
        }
        if (startsWith(header, 0x50, 0x4B, 0x03, 0x04)) {
            // Both DOCX and XLSX are ZIP containers; distinguish by the internal entry list is
            // overkill for validation — accept as OOXML and keep the declared type.
            String lower = filename == null ? "" : filename.toLowerCase();
            if (lower.endsWith(".xlsx")) {
                return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            }
            return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        }
        // SVG is XML — sniff the preamble and require an <svg element.
        String textPrefix = new String(header, StandardCharsets.UTF_8).stripLeading();
        if ((textPrefix.startsWith("<?xml") || textPrefix.startsWith("<svg"))
                && textPrefix.toLowerCase().contains("<svg")) {
            return "image/svg+xml";
        }
        return null;
    }

    private static boolean startsWith(byte[] data, int... expected) {
        if (data.length < expected.length) {
            return false;
        }
        for (int i = 0; i < expected.length; i++) {
            if ((data[i] & 0xFF) != expected[i]) {
                return false;
            }
        }
        return true;
    }

    public static boolean isAllowed(String contentType) {
        return ALLOWED.contains(contentType);
    }

    public static String allowedTypesDescription() {
        return "PNG, JPEG, WebP, GIF, SVG, PDF, DOCX, XLSX";
    }

    static byte[] copyHeader(byte[] source, int length) {
        return Arrays.copyOf(source, Math.min(source.length, length));
    }
}
