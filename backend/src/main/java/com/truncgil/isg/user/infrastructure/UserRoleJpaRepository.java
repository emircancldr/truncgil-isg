package com.truncgil.isg.user.infrastructure;

import com.truncgil.isg.user.domain.UserRole;
import com.truncgil.isg.user.domain.UserRoleRepository;
import com.truncgil.isg.user.domain.UserRoleId;
import org.springframework.data.jpa.repository.JpaRepository;

interface UserRoleJpaRepository extends JpaRepository<UserRole, UserRoleId>, UserRoleRepository {
}
