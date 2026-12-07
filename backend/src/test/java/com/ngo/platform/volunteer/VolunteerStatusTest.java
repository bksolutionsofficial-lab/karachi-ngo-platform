package com.ngo.platform.volunteer;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Volunteer applications move through an explicit lifecycle; a decision is terminal.
 *
 * <p>This pins the set of statuses the API accepts and the rule that only a pending or in-review
 * application may be decided — re-approving an already-approved application would create a second
 * volunteer record for the same person.
 */
class VolunteerStatusTest {

    @Test
    @DisplayName("application statuses cover the documented lifecycle")
    void applicationLifecycle() {
        List<String> statuses = Arrays.stream(VolunteerApplication.Status.values()).map(Enum::name).toList();
        assertThat(statuses).containsExactlyInAnyOrder(
                "PENDING", "UNDER_REVIEW", "APPROVED", "REJECTED", "WITHDRAWN");
    }

    @Test
    @DisplayName("a decided application cannot be decided again")
    void decisionsAreTerminal() {
        assertThat(VolunteerApplication.Status.APPROVED.isDecided()).isTrue();
        assertThat(VolunteerApplication.Status.REJECTED.isDecided()).isTrue();
        assertThat(VolunteerApplication.Status.PENDING.isDecided()).isFalse();
        assertThat(VolunteerApplication.Status.UNDER_REVIEW.isDecided()).isFalse();
    }

    @Test
    @DisplayName("a withdrawn application cannot be reopened")
    void withdrawnIsNotReviewable() {
        assertThat(VolunteerApplication.Status.WITHDRAWN.isReviewable()).isFalse();
        assertThat(VolunteerApplication.Status.WITHDRAWN.isDecided()).isFalse();
        assertThat(VolunteerApplication.Status.WITHDRAWN.createsVolunteer()).isFalse();
    }

    @Test
    @DisplayName("pending and in-review applications are the only reviewable states")
    void reviewableStates() {
        assertThat(VolunteerApplication.Status.PENDING.isReviewable()).isTrue();
        assertThat(VolunteerApplication.Status.UNDER_REVIEW.isReviewable()).isTrue();
        assertThat(VolunteerApplication.Status.APPROVED.isReviewable()).isFalse();
        assertThat(VolunteerApplication.Status.REJECTED.isReviewable()).isFalse();
    }

    @Test
    @DisplayName("only approval produces a volunteer")
    void onlyApprovalCreatesAVolunteer() {
        assertThat(VolunteerApplication.Status.APPROVED.createsVolunteer()).isTrue();
        assertThat(VolunteerApplication.Status.REJECTED.createsVolunteer()).isFalse();
        assertThat(VolunteerApplication.Status.UNDER_REVIEW.createsVolunteer()).isFalse();
        assertThat(VolunteerApplication.Status.PENDING.createsVolunteer()).isFalse();
    }
}
