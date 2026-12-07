package com.ngo.platform.donation.dto;

import java.math.BigDecimal;
import java.util.List;

/** Real aggregates for the finance dashboard and public transparency page. */
public record FinancialSummary(
        BigDecimal verifiedTotal,
        BigDecimal pendingTotal,
        long verifiedCount,
        long pendingCount,
        long donorCount,
        String currency,
        List<MonthlyTotal> monthly,
        List<MethodTotal> byMethod) {

    public record MonthlyTotal(String month, BigDecimal total, long count) {
    }

    public record MethodTotal(String method, BigDecimal total, long count) {
    }
}
