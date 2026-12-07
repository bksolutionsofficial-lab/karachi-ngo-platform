package com.ngo.platform.donation.dto;

import com.ngo.platform.donation.Donor;

/** Donor details. Returned only to callers holding VIEW_DONATION; never public. */
public record DonorResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String address,
        boolean anonymous,
        String notes) {

    public static DonorResponse from(Donor donor) {
        return new DonorResponse(donor.getId(), donor.getFullName(), donor.getEmail(), donor.getPhone(),
                donor.getAddress(), donor.isAnonymous(), donor.getNotes());
    }
}
