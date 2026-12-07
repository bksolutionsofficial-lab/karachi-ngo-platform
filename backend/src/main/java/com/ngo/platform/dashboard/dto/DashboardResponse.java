package com.ngo.platform.dashboard.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Every figure here is a live aggregate; nothing is hardcoded. */
public record DashboardResponse(
        Stats stats,
        List<AuditEntry> recentActivity,
        List<PendingItem> pendingWork,
        List<UpcomingEvent> upcomingEvents) {

    public record Stats(
            long totalUsers,
            long activeUsers,
            long totalProjects,
            long publishedProjects,
            long publishedPrograms,
            long publishedCampaigns,
            long publishedArticles,
            BigDecimal verifiedDonationTotal,
            long pendingDonations,
            long newInquiries,
            long pendingVolunteerApplications,
            long totalVolunteers,
            long publishedReports,
            long mediaItems,
            long unreadNotifications,
            long auditEvents24h) {
    }

    public record AuditEntry(Long id, String action, String module, String summary, String actorEmail,
                             Instant createdAt) {
    }

    public record PendingItem(String type, String label, long count, String link) {
    }

    public record UpcomingEvent(Long id, String title, Instant startsAt, String location) {
    }
}
