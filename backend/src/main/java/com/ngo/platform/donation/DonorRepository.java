package com.ngo.platform.donation;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DonorRepository extends JpaRepository<Donor, Long> {
    Optional<Donor> findByEmailIgnoreCaseAndDeletedAtIsNull(String email);
    long countByDeletedAtIsNull();
}
