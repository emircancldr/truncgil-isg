package com.truncgil.isg.user.infrastructure;

import com.truncgil.isg.user.domain.Role;
import com.truncgil.isg.user.domain.RoleRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface RoleJpaRepository extends JpaRepository<Role, UUID>, RoleRepository {

    @Override
    @Query("""
            select r.code from UserRole ur join Role r on r.id = ur.id.roleId
            where ur.id.userId = :userId""")
    List<String> findCodesByUserId(@Param("userId") UUID userId);

    /** Loads the permissions in the same query, avoiding one query per role. */
    @Override
    @EntityGraph(attributePaths = "permissions")
    List<Role> findAllByOrderByCodeAsc();
}
