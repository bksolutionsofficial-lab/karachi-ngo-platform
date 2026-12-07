package com.ngo.platform.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Opaque secret generation and hashing.
 *
 * <p>Refresh tokens, password-reset tokens, invitation tokens and recovery codes are random
 * 256-bit values. Only their SHA-256 hash is persisted, so a database disclosure does not yield
 * usable credentials.
 */
public final class TokenUtil {

    private static final SecureRandom RANDOM = new SecureRandom();

    private TokenUtil() {
    }

    /** URL-safe random token, 256 bits of entropy. */
    public static String randomToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /**
     * Numeric recovery code formatted as xxxx-xxxx: eight digits, which is what
     * {@code substring(4, 8)} below requires. Reading one byte per digit avoids both the
     * bias of {@code % 10} on a byte and the {@code Math.abs(Integer.MIN_VALUE)} trap.
     */
    public static String recoveryCode() {
        byte[] bytes = new byte[8];
        RANDOM.nextBytes(bytes);
        StringBuilder digits = new StringBuilder(8);
        for (byte b : bytes) {
            digits.append(Byte.toUnsignedInt(b) % 10);
        }
        return digits.substring(0, 4) + "-" + digits.substring(4, 8);
    }

    public static String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is required", ex);
        }
    }

    /** Constant-time comparison for hex digests. */
    public static boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
