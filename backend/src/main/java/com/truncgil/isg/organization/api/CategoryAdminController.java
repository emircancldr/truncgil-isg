package com.truncgil.isg.organization.api;

import com.truncgil.isg.organization.application.CategoryAdminService;
import com.truncgil.isg.organization.application.CategoryCommands.CreateCategory;
import com.truncgil.isg.organization.application.CategoryCommands.UpdateCategory;
import com.truncgil.isg.organization.application.CategoryView;
import com.truncgil.isg.shared.api.ETags;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Hazard categories with default unit and priority. Changes need the record's ETag in
 * {@code If-Match}.
 */
@RestController
@RequestMapping("/api/v1/admin/categories")
@PreAuthorize("hasAuthority('admin.organization')")
@Tag(name = "Admin: categories")
class CategoryAdminController {

    private final CategoryAdminService service;

    CategoryAdminController(CategoryAdminService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(operationId = "listCategories")
    List<CategoryView> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    @Operation(operationId = "getCategory")
    ResponseEntity<CategoryView> get(@PathVariable UUID id) {
        CategoryView view = service.get(id);
        return ETags.ok(view, view.version());
    }

    @PostMapping
    @Operation(operationId = "createCategory", summary = "Create a category or a sub category")
    ResponseEntity<CategoryView> create(@Valid @RequestBody CreateCategory command) {
        CategoryView view = service.create(command);
        return ETags.created(view.id(), view, view.version());
    }

    @PutMapping("/{id}")
    @Operation(operationId = "updateCategory")
    ResponseEntity<CategoryView> update(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody UpdateCategory command) {
        CategoryView view = service.update(id, ETags.version(ifMatch), command);
        return ETags.ok(view, view.version());
    }

    @PostMapping("/{id}/deactivate")
    @Operation(operationId = "deactivateCategory", summary = "Deactivate a category")
    ResponseEntity<CategoryView> deactivate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        CategoryView view = service.deactivate(id, ETags.version(ifMatch));
        return ETags.ok(view, view.version());
    }

    @PostMapping("/{id}/activate")
    @Operation(operationId = "activateCategory", summary = "Reactivate a category")
    ResponseEntity<CategoryView> activate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        CategoryView view = service.activate(id, ETags.version(ifMatch));
        return ETags.ok(view, view.version());
    }
}
