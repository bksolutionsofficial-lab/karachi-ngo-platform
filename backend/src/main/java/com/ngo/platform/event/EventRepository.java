package com.ngo.platform.event;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface EventRepository extends JpaRepository<Event, Long>, JpaSpecificationExecutor<Event> {

    Optional<Event> findBySlugAndDeletedAtIsNull(String slug);
    Optional<Event> findByIdAndDeletedAtIsNull(Long id);
    boolean existsBySlugAndDeletedAtIsNull(String slug);
    long countByDeletedAtIsNull();
    long countByStatusAndDeletedAtIsNull(Event.Status status);
    List<Event> findTop5ByStatusAndStartsAtAfterAndDeletedAtIsNullOrderByStartsAtAsc(Event.Status status, Instant after);
}
