package com.ngo.platform.cms;

import com.ngo.platform.common.enums.PublishStatus;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Publishes page drafts whose {@code scheduledPublishAt} has elapsed.
 *
 * <p>In a multi-instance deployment this must be guarded by a distributed lock; for the current
 * single-instance topology the update is idempotent so duplicate execution is harmless.
 */
@Component
public class ContentScheduler {

    private static final Logger log = LoggerFactory.getLogger(ContentScheduler.class);

    private final CmsPageRepository pageRepository;

    public ContentScheduler(CmsPageRepository pageRepository) {
        this.pageRepository = pageRepository;
    }

    @Scheduled(fixedDelayString = "${app.scheduling.scheduled-publish-ms:60000}")
    @Transactional
    public void publishDuePages() {
        Instant now = Instant.now();
        var spec = org.springframework.data.jpa.domain.Specification.<CmsPage>where((root, q, cb) -> cb.and(
                cb.equal(root.get("status"), PublishStatus.DRAFT),
                cb.isNotNull(root.get("scheduledPublishAt")),
                cb.lessThanOrEqualTo(root.get("scheduledPublishAt"), now),
                cb.isNull(root.get("deletedAt"))));
        var due = pageRepository.findAll(spec);
        for (CmsPage page : due) {
            page.setStatus(PublishStatus.PUBLISHED);
            page.setPublishedAt(now);
            page.setScheduledPublishAt(null);
            pageRepository.save(page);
            log.info("Scheduled publication applied to page {}", page.getSlug());
        }
    }
}
