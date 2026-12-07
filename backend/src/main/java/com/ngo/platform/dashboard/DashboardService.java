package com.ngo.platform.dashboard;

import com.ngo.platform.audit.AuditLog;
import com.ngo.platform.audit.AuditService;
import com.ngo.platform.campaign.CampaignRepository;
import com.ngo.platform.common.enums.PublishStatus;
import com.ngo.platform.dashboard.dto.DashboardResponse;
import com.ngo.platform.donation.Donation;
import com.ngo.platform.donation.DonationRepository;
import com.ngo.platform.event.EventRepository;
import com.ngo.platform.inquiry.InquiryService;
import com.ngo.platform.media.MediaService;
import com.ngo.platform.news.NewsArticleRepository;
import com.ngo.platform.notification.NotificationService;
import com.ngo.platform.program.ProgramRepository;
import com.ngo.platform.project.ProjectRepository;
import com.ngo.platform.report.TransparencyReportRepository;
import com.ngo.platform.security.UserPrincipal;
import com.ngo.platform.user.UserRepository;
import com.ngo.platform.volunteer.VolunteerApplicationRepository;
import com.ngo.platform.volunteer.VolunteerRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Dashboard aggregation.
 *
 * <p>Every stat comes from a repository count/sum. Widgets are omitted when the caller lacks the
 * relevant VIEW permission, so the UI never shows numbers a user is not entitled to see.
 */
@Service
public class DashboardService {

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final ProgramRepository programRepository;
    private final CampaignRepository campaignRepository;
    private final NewsArticleRepository newsRepository;
    private final DonationRepository donationRepository;
    private final VolunteerApplicationRepository applicationRepository;
    private final VolunteerRepository volunteerRepository;
    private final com.ngo.platform.report.TransparencyReportRepository reportRepository;
    private final MediaService mediaService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final InquiryService inquiryService;
    private final EventRepository eventRepository;

    public DashboardService(UserRepository userRepository, ProjectRepository projectRepository,
                            ProgramRepository programRepository, CampaignRepository campaignRepository,
                            NewsArticleRepository newsRepository, DonationRepository donationRepository,
                            VolunteerApplicationRepository applicationRepository,
                            VolunteerRepository volunteerRepository,
                            TransparencyReportRepository reportRepository, MediaService mediaService,
                            NotificationService notificationService, AuditService auditService,
                            InquiryService inquiryService, EventRepository eventRepository) {
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.programRepository = programRepository;
        this.campaignRepository = campaignRepository;
        this.newsRepository = newsRepository;
        this.donationRepository = donationRepository;
        this.applicationRepository = applicationRepository;
        this.volunteerRepository = volunteerRepository;
        this.reportRepository = reportRepository;
        this.mediaService = mediaService;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.inquiryService = inquiryService;
        this.eventRepository = eventRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse build(UserPrincipal principal) {
        boolean canSeeFinance = principal.hasPermission("VIEW_FINANCIALS")
                || principal.hasPermission("VIEW_DONATION");
        boolean canSeeInquiries = principal.hasPermission("VIEW_INQUIRY");
        boolean canSeeVolunteers = principal.hasPermission("VIEW_VOLUNTEER");

        DashboardResponse.Stats stats = new DashboardResponse.Stats(
                principal.hasPermission("VIEW_USER") ? userRepository.countByDeletedAtIsNull() : 0,
                principal.hasPermission("VIEW_USER")
                        ? userRepository.countByStatusAndDeletedAtIsNull(
                                com.ngo.platform.common.enums.UserStatus.ACTIVE) : 0,
                projectRepository.countByDeletedAtIsNull(),
                projectRepository.countByPublishStatusAndDeletedAtIsNull(PublishStatus.PUBLISHED),
                programRepository.countByDeletedAtIsNull(),
                campaignRepository.countByPublishStatusAndDeletedAtIsNull(PublishStatus.PUBLISHED),
                newsRepository.countByStatusAndDeletedAtIsNull(PublishStatus.PUBLISHED),
                canSeeFinance ? donationRepository.sumByStatus(Donation.Status.VERIFIED) : BigDecimal.ZERO,
                canSeeFinance
                        ? donationRepository.countByStatusAndDeletedAtIsNull(Donation.Status.PENDING) : 0,
                canSeeInquiries ? inquiryService.countNew() : 0,
                canSeeVolunteers
                        ? applicationRepository.countByStatus(
                                com.ngo.platform.volunteer.VolunteerApplication.Status.PENDING) : 0,
                canSeeVolunteers ? volunteerRepository.countByDeletedAtIsNull() : 0,
                reportRepository.countByStatusAndDeletedAtIsNull(PublishStatus.PUBLISHED),
                mediaService.totalCount(),
                notificationService.unreadCount(principal.userId()),
                principal.hasPermission("VIEW_AUDIT_LOG") ? auditService.countLast24Hours() : 0);

        List<DashboardResponse.AuditEntry> activity = new ArrayList<>();
        if (principal.hasPermission("VIEW_AUDIT_LOG")) {
            for (AuditLog log : auditService.recent()) {
                activity.add(new DashboardResponse.AuditEntry(log.getId(), log.getAction(), log.getModule(),
                        log.getSummary(), log.getActorEmail(), log.getCreatedAt()));
            }
        }

        List<DashboardResponse.PendingItem> pending = new ArrayList<>();
        if (canSeeFinance) {
            long count = donationRepository.countByStatusAndDeletedAtIsNull(Donation.Status.PENDING);
            if (count > 0) {
                pending.add(new DashboardResponse.PendingItem("DONATION", "Donations awaiting verification",
                        count, "/admin/donations?status=PENDING"));
            }
        }
        if (canSeeVolunteers) {
            long count = applicationRepository.countByStatus(
                    com.ngo.platform.volunteer.VolunteerApplication.Status.PENDING);
            if (count > 0) {
                pending.add(new DashboardResponse.PendingItem("VOLUNTEER", "Volunteer applications to review",
                        count, "/admin/volunteers/applications?status=PENDING"));
            }
        }
        if (canSeeInquiries) {
            long count = inquiryService.countNew();
            if (count > 0) {
                pending.add(new DashboardResponse.PendingItem("INQUIRY", "New inquiries", count,
                        "/admin/inquiries?status=NEW"));
            }
        }
        if (principal.hasPermission("PUBLISH_PAGE")) {
            long drafts = 0;
            // Draft counting is done via the CMS list endpoint in the UI; no aggregate is fabricated here.
            pending.add(new DashboardResponse.PendingItem("CONTENT", "Review content drafts", drafts,
                    "/admin/cms/pages"));
        }

        List<DashboardResponse.UpcomingEvent> upcoming = new ArrayList<>();
        for (var event : eventRepository.findTop5ByStatusAndStartsAtAfterAndDeletedAtIsNullOrderByStartsAtAsc(
                com.ngo.platform.event.Event.Status.PUBLISHED, Instant.now())) {
            upcoming.add(new DashboardResponse.UpcomingEvent(event.getId(), event.getTitle(),
                    event.getStartsAt(), event.getLocationName()));
        }

        return new DashboardResponse(stats, activity, pending, upcoming);
    }
}
