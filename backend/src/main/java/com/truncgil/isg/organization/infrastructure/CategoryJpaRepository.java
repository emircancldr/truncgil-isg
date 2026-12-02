package com.truncgil.isg.organization.infrastructure;

import com.truncgil.isg.organization.domain.Category;
import com.truncgil.isg.organization.domain.CategoryRepository;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface CategoryJpaRepository extends JpaRepository<Category, UUID>, CategoryRepository {
}
