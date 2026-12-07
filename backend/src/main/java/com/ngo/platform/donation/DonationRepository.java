package com.ngo.platform.donation;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DonationRepository extends JpaRepository<Donation, Long>, JpaSpecificationExecutor<Donation> {

    boolean existsByReferenceNumber(String referenceNumber);

    long countByDeletedAtIsNull();

    long countByStatusAndDeletedAtIsNull(Donation.Status status);

    @Query("select coalesce(sum(d.amount), 0) from Donation d where d.status = :status and d.deletedAt is null")
    BigDecimal sumByStatus(@Param("status") Donation.Status status);

    /**
     * Verified total per campaign. Only VERIFIED donations count — PENDING rows never inflate a
     * public campaign total.
     */
    @Query("select d.campaignId, coalesce(sum(d.amount), 0) from Donation d "
            + "where d.status = com.ngo.platform.donation.Donation.Status.VERIFIED "
            + "and d.deletedAt is null and d.campaignId in :campaignIds group by d.campaignId")
    List<Object[]> sumVerifiedByCampaignIds(@Param("campaignIds") List<Long> campaignIds);

    @Query("select coalesce(sum(d.amount), 0) from Donation d where d.status = "
            + "com.ngo.platform.donation.Donation.Status.VERIFIED and d.deletedAt is null "
            + "and d.campaignId = :campaignId")
    BigDecimal sumVerifiedForCampaign(@Param("campaignId") Long campaignId);

    @Query("select count(distinct d.donorId) from Donation d where d.deletedAt is null")
    long countDistinctDonors();

    @Query("select function('date_trunc', 'month', d.donationDate), coalesce(sum(d.amount), 0), count(d) "
            + "from Donation d where d.status = com.ngo.platform.donation.Donation.Status.VERIFIED "
            + "and d.deletedAt is null and d.donationDate >= :from group by function('date_trunc', 'month', d.donationDate) "
            + "order by function('date_trunc', 'month', d.donationDate)")
    List<Object[]> monthlyVerifiedTotals(@Param("from") LocalDate from);

    @Query("select d.paymentMethod, coalesce(sum(d.amount), 0), count(d) from Donation d "
            + "where d.status = com.ngo.platform.donation.Donation.Status.VERIFIED and d.deletedAt is null "
            + "group by d.paymentMethod")
    List<Object[]> totalsByPaymentMethod();
}
