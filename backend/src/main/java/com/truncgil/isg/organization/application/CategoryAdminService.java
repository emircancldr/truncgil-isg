package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.application.CategoryCommands.CreateCategory;
import com.truncgil.isg.organization.application.CategoryCommands.UpdateCategory;
import com.truncgil.isg.organization.domain.Category;
import com.truncgil.isg.organization.domain.CategoryRepository;
import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitRepository;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CategoryAdminService {

    private final CategoryRepository categories;
    private final UnitRepository units;

    CategoryAdminService(CategoryRepository categories, UnitRepository units) {
        this.categories = categories;
        this.units = units;
    }

    @Transactional(readOnly = true)
    public List<CategoryView> list() {
        return categories.findAllByOrderByCodeAsc().stream().map(CategoryView::of).toList();
    }

    @Transactional(readOnly = true)
    public CategoryView get(UUID id) {
        return CategoryView.of(load(id));
    }

    public CategoryView create(CreateCategory command) {
        if (categories.findByCode(command.code()).isPresent()) {
            throw new ConflictException("CODE_ALREADY_USED",
                    "Category code " + command.code() + " is already used.");
        }
        Category category = command.parentId() == null
                ? new Category(command.code(), command.name())
                : load(command.parentId()).subCategory(command.code(), command.name());
        category.routeTo(activeUnit(command.defaultUnitId()), command.defaultPriority());
        return CategoryView.of(categories.saveAndFlush(category));
    }

    public CategoryView update(UUID id, int version, UpdateCategory command) {
        Category category = load(id);
        category.checkVersion(version);
        category.rename(command.name());
        category.routeTo(activeUnit(command.defaultUnitId()), command.defaultPriority());
        return CategoryView.of(categories.saveAndFlush(category));
    }

    public CategoryView deactivate(UUID id, int version) {
        Category category = load(id);
        category.checkVersion(version);
        category.deactivate();
        return CategoryView.of(categories.saveAndFlush(category));
    }

    public CategoryView activate(UUID id, int version) {
        Category category = load(id);
        category.checkVersion(version);
        category.activate();
        return CategoryView.of(categories.saveAndFlush(category));
    }

    private Unit activeUnit(UUID unitId) {
        if (unitId == null) {
            return null;
        }
        return units.findById(unitId)
                .filter(Unit::isActive)
                .orElseThrow(() -> new BusinessRuleException("INVALID_UNIT",
                        "The default unit must be an active unit."));
    }

    private Category load(UUID id) {
        return categories.findById(id).orElseThrow(() -> new NotFoundException("Category", id));
    }
}
