package com.ngo.platform.campaign;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.campaign.dto.CampaignRequest;
import com.ngo.platform.campaign.dto.CampaignResponse;
import com.ngo.platform.common.ContentMapper;
import com.ngo.platform.common.ContentQuery;
import com.ngo.platform.common.HtmlSanitizer;
import com.ngo.platform.common.SlugUtil;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.common.enums.PublishStatus;
import com.ngo.platform.donation.DonationRepository;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.security.UserPrincipal;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Campaigns with a strict rule: the public "raised" figure is the sum of VERIFIED donations only.
 * Unverified or rejected payments never affect the number shown to supporters.
 */
@Service
public class CampaignService {

    private static final Set<String> SORTABLE = Set.of("title", "createdAt", "updatedAt", "endDate", "goalAmount");

    private final CampaignRepository repository;
    private final DonationRepository donationRepository;
    private final HtmlSanitizer htmlSanitizer;
    private final ContentMapper contentMapper;
    private final AuditService auditService;

    public CampaignService(CampaignRepository repository, DonationRepository donationRepository,
                           HtmlSanitizer htmlSanitizer, ContentMapper contentMapper, AuditService auditService) {
        this.repository = repository;
        this.donationRepository = donationRepository;
        this.htmlSanitizer = htmlSanitizer;
        this.contentMapper = contentMapper;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<CampaignResponse> search(ContentQuery query) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Campaign>where((root, q, cb) -> cb.isNull(root.get("deletedAt")));
        if (query.q() != null && !query.q().isBlank()) {
            String like = "%" + query.q().toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("title")), like),
                    cb.like(cb.lower(root.get("slug")), like)));
        }
        if (query.status() != null && !query.status().isBlank()) {
            PublishStatus status = PublishStatus.valueOf(query.status().toUpperCase());
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        var page = repository.findAll(spec, query.pageable());
        Map<Long, BigDecimal> raised = raisedByCampaign(page.getContent().stream().map(Campaign::getId).toList());
        return PageResponse.of(page, campaign -> toResponse(campaign,
                raised.getOrDefault(campaign.getId(), BigDecimal.ZERO)));
    }

    @Transactional(readOnly = true)
    public CampaignResponse get(Long id) {
        Campaign campaign = require(id);
        return toResponse(campaign, donationRepository.sumVerifiedForCampaign(id));
    }

    @Transactional
    public CampaignResponse create(CampaignRequest request, UserPrincipal actor) {
        Campaign campaign = new Campaign(SlugUtil.unique(SlugUtil.slugify(request.title()),
                repository::existsBySlugAndDeletedAtIsNull), request.title().trim());
        apply(campaign, request);
        campaign.setCreatedBy(actor.userId());
        campaign.setUpdatedBy(actor.userId());
        repository.save(campaign);
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.CAMPAIGNS, "Campaign", campaign.getId(),
                "Created campaign " + campaign.getSlug(), null);
        return toResponse(campaign, BigDecimal.ZERO);
    }

    @Transactional
    public CampaignResponse update(Long id, CampaignRequest request, UserPrincipal actor) {
        Campaign campaign = require(id);
        campaign.setTitle(request.title().trim());
        apply(campaign, request);
        campaign.setUpdatedBy(actor.userId());
        repository.save(campaign);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.CAMPAIGNS, "Campaign", id,
                "Updated campaign " + campaign.getSlug(), null);
        return toResponse(campaign, donationRepository.sumVerifiedForCampaign(id));
    }

    @Transactional
    public CampaignResponse publish(Long id, boolean publish, UserPrincipal actor) {
        Campaign campaign = require(id);
        campaign.setStatus(publish ? PublishStatus.PUBLISHED : PublishStatus.DRAFT);
        campaign.setPublishedAt(publish ? Instant.now() : null);
        campaign.setUpdatedBy(actor.userId());
        repository.save(campaign);
        auditService.record(publish ? AuditAction.CONTENT_PUBLISHED : AuditAction.CONTENT_UNPUBLISHED,
                AuditModule.CAMPAIGNS, "Campaign", id,
                (publish ? "Published " : "Unpublished ") + campaign.getSlug(), null);
        return toResponse(campaign, donationRepository.sumVerifiedForCampaign(id));
    }

    @Transactional
    public void delete(Long id, UserPrincipal actor) {
        Campaign campaign = require(id);
        if (donationRepository.sumVerifiedForCampaign(id).signum() > 0) {
            throw new BusinessRuleException(
                    "This campaign has verified donations and cannot be deleted. Archive it instead.");
        }
        campaign.setDeletedAt(Instant.now());
        campaign.setStatus(PublishStatus.ARCHIVED);
        campaign.setUpdatedBy(actor.userId());
        repository.save(campaign);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.CAMPAIGNS, "Campaign", id,
                "Deleted campaign " + campaign.getSlug(), null);
    }

    @Transactional(readOnly = true)
    public List<CampaignResponse> publicList() {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Campaign>where((root, q, cb) -> cb.and(
                        cb.isNull(root.get("deletedAt")),
                        cb.equal(root.get("status"), PublishStatus.PUBLISHED)));
        List<Campaign> campaigns = repository.findAll(spec, org.springframework.data.domain.Sort.by(
                org.springframework.data.domain.Sort.Direction.DESC, "publishedAt"));
        Map<Long, BigDecimal> raised = raisedByCampaign(campaigns.stream().map(Campaign::getId).toList());
        return campaigns.stream()
                .map(campaign -> toResponse(campaign, raised.getOrDefault(campaign.getId(), BigDecimal.ZERO)))
                .toList();
    }

    @Transactional(readOnly = true)
    public CampaignResponse publicDetail(String slug) {
        Campaign campaign = repository.findBySlugAndDeletedAtIsNull(slug)
                .filter(Campaign::isPubliclyVisible)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign", slug));
        return toResponse(campaign, donationRepository.sumVerifiedForCampaign(campaign.getId()));
    }

    @Transactional(readOnly = true)
    public long countPublished() {
        return repository.countByPublishStatusAndDeletedAtIsNull(PublishStatus.PUBLISHED);
    }

    private Map<Long, BigDecimal> raisedByCampaign(List<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        Map<Long, BigDecimal> totals = new HashMap<>();
        for (Object[] row : donationRepository.sumVerifiedByCampaignIds(ids)) {
            totals.put((Long) row[0], (BigDecimal) row[1]);
        }
        return totals;
    }

    private void apply(Campaign campaign, CampaignRequest request) {
        campaign.setShortDescription(trim(request.shortDescription()));
        campaign.setDescriptionHtml(htmlSanitizer.sanitize(request.descriptionHtml()));
        campaign.setCoverImageId(request.coverImageId());
        campaign.setGoalAmount(request.goalAmount());
        if (request.currency() != null) {
            campaign.setCurrency(request.currency());
        }
        if (request.startDate() != null && request.endDate() != null
                && request.endDate().isBefore(request.startDate())) {
            throw new BusinessRuleException("The end date cannot be before the start date");
        }
        campaign.setStartDate(request.startDate());
        campaign.setEndDate(request.endDate());
        campaign.setFeatured(request.featured());
        campaign.setSeoTitle(trim(request.seoTitle()));
        campaign.setSeoDescription(trim(request.seoDescription()));
    }

    private CampaignResponse toResponse(Campaign campaign, BigDecimal raised) {
        return CampaignResponse.from(campaign, contentMapper.mediaUrl(campaign.getCoverImageId()),
                raised == null ? BigDecimal.ZERO : raised);
    }

    private Campaign require(Long id) {
        return repository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign", id));
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
