package com.truncgil.isg.user.infrastructure;

import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface AppUserJpaRepository extends JpaRepository<AppUser, UUID>, AppUserRepository {
}
