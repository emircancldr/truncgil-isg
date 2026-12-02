package com.truncgil.isg.organization.infrastructure;

import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface SiteJpaRepository extends JpaRepository<Site, UUID>, SiteRepository {
}
