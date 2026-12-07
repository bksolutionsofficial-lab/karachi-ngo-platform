package com.ngo.platform.user;

import com.ngo.platform.common.enums.UserStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmailIgnoreCaseAndDeletedAtIsNull(String email);

    Optional<User> findByIdAndDeletedAtIsNull(Long id);

    boolean existsByEmailIgnoreCaseAndDeletedAtIsNull(String email);

    long countByDeletedAtIsNull();

    long countByStatusAndDeletedAtIsNull(UserStatus status);

    @Query("select count(distinct u) from User u join u.roles r "
            + "where r.code = 'SUPER_ADMIN' and u.status = 'ACTIVE' and u.deletedAt is null")
    long countActiveSuperAdmins();

    @Query("select u from User u where u.deletedAt is null and u.status = 'ACTIVE' "
            + "and exists (select 1 from u.roles r where r.code in :roleCodes)")
    List<User> findActiveUsersWithAnyRole(@Param("roleCodes") List<String> roleCodes);

    @Query("select distinct u from User u join u.roles r where r.code = :roleCode and u.deletedAt is null")
    List<User> findAllByRoleCode(@Param("roleCode") String roleCode);
}
