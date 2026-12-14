package com.truncgil.isg.user.infrastructure;

import com.truncgil.isg.user.application.UserQueries;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.UserStatus;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface AppUserJpaRepository
        extends JpaRepository<AppUser, UUID>, AppUserRepository, UserQueries {

    /** A role matches when granted directly or held in the filtered unit, or in any. */
    String FILTER = """
             where (lower(u.fullName) like :pattern escape '\\'
                    or lower(u.employeeNo) like :pattern escape '\\'
                    or lower(coalesce(u.email, '')) like :pattern escape '\\')
               and (:status is null or u.status = :status)
               and (:unitId is null or exists (
                    select 1 from UnitMember m where m.id.userId = u.id and m.id.unitId = :unitId))
               and (:roleCode is null or exists (
                    select 1 from UserRole ur join Role r on r.id = ur.id.roleId
                    where ur.id.userId = u.id and r.code = :roleCode) or exists (
                    select 1 from UnitMember um where um.id.userId = u.id
                    and (:unitId is null or um.id.unitId = :unitId)
                    and concat('UNIT_', cast(um.memberRole as string)) = :roleCode))""";

    /** Uses {@code lower(email)} so the query hits the unique index on that expression. */
    @Override
    @Query("select u from AppUser u where lower(u.email) = lower(:email)")
    Optional<AppUser> findByEmailIgnoreCase(@Param("email") String email);

    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<AppUser> findWithLockById(UUID id);

    @Override
    @Query(value = "select u from AppUser u " + FILTER,
            countQuery = "select count(u) from AppUser u " + FILTER)
    Page<AppUser> search(@Param("pattern") String pattern, @Param("status") UserStatus status,
            @Param("unitId") UUID unitId, @Param("roleCode") String roleCode, Pageable pageable);

    @Override
    @Query("select u.id from AppUser u " + FILTER)
    List<UUID> searchIds(@Param("pattern") String pattern, @Param("status") UserStatus status,
            @Param("unitId") UUID unitId, @Param("roleCode") String roleCode);
}
