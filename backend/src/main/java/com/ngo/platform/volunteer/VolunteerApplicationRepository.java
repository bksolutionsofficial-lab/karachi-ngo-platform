package com.ngo.platform.volunteer;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface VolunteerApplicationRepository extends JpaRepository<VolunteerApplication, Long>,
        JpaSpecificationExecutor<VolunteerApplication> {

    Optional<VolunteerApplication> findByIdAndStatusNot(Long id, VolunteerApplication.Status status);
    long countByStatus(VolunteerApplication.Status status);
}
