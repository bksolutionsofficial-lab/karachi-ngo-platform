package com.ngo.platform.donation;

import com.ngo.platform.exception.BusinessRuleException;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Rejects cardholder data at the boundary of the donation module.
 *
 * <p>The platform records donations manually against a bank statement — there is no payment
 * gateway and therefore no reason for a card number, expiry or security code to be stored. A
 * number typed into a free-text notes field would outlive the record it belongs to and pull the
 * whole deployment into PCI-DSS scope, so it is refused rather than masked.
 *
 * <p>Kept as a standalone unit rather than a private method on the service so the rule can be
 * tested directly, without a database or a service graph.
 */
public final class CardDataGuard {

    /** A 13–19 digit run, optionally grouped in fours with spaces or hyphens (the usual card layout). */
    private static final Pattern CARD_NUMBER = Pattern.compile(
            "\\b(?:\\d{13,19}|\\d{4}[ -]\\d{4}[ -]\\d{4}[ -]\\d{4})\\b");

    private static final Pattern SECURITY_CODE = Pattern.compile("\\b(?:cvv|cvc|cid|card\\s*code)\\b");

    private static final Pattern EXPIRY = Pattern.compile("\\b(?:exp|expiry|expires)\\s*[:=]?\\s*\\d{1,2}\\s*/\\s*\\d{2,4}\\b");

    private CardDataGuard() {
    }

    /**
     * @return true when the text looks like it contains cardholder data.
     */
    public static boolean containsCardData(String... fields) {
        StringBuilder combined = new StringBuilder();
        for (String field : fields) {
            if (field != null && !field.isBlank()) {
                combined.append(field.toLowerCase(Locale.ROOT)).append(' ');
            }
        }
        String text = combined.toString();
        return !text.isBlank()
                && (CARD_NUMBER.matcher(text).find()
                || SECURITY_CODE.matcher(text).find()
                || EXPIRY.matcher(text).find());
    }

    /** @throws BusinessRuleException when card data is present. */
    public static void rejectIfPresent(String... fields) {
        if (containsCardData(fields)) {
            throw new BusinessRuleException(
                    "Do not record card numbers, expiry dates or security codes. "
                            + "Use the bank transaction reference only.");
        }
    }
}
