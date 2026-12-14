package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.application.SiteCommands.CreateSite;
import com.truncgil.isg.organization.application.SiteCommands.UpdateSite;
import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class SiteAdminService {

    private final SiteRepository sites;

    SiteAdminService(SiteRepository sites) {
        this.sites = sites;
    }

    @Transactional(readOnly = true)
    public List<SiteView> list() {
        return sites.findAllByOrderByCodeAsc().stream().map(SiteView::of).toList();
    }

    @Transactional(readOnly = true)
    public SiteView get(UUID id) {
        return SiteView.of(load(id));
    }

    public SiteView create(CreateSite command) {
        if (sites.findByCode(command.code()).isPresent()) {
            throw new ConflictException("CODE_ALREADY_USED",
                    "Site code " + command.code() + " is already used.");
        }
        Site site = new Site(command.code(), command.name());
        site.updateDetails(command.name(), command.address());
        if (command.boundary() != null) {
            site.defineBoundary(command.boundary().toJts());
        }
        return SiteView.of(sites.saveAndFlush(site));
    }

    public SiteView update(UUID id, int version, UpdateSite command) {
        Site site = load(id);
        site.checkVersion(version);
        site.updateDetails(command.name(), command.address());
        site.defineBoundary(command.boundary() == null ? null : command.boundary().toJts());
        return SiteView.of(sites.saveAndFlush(site));
    }

    public SiteView deactivate(UUID id, int version) {
        Site site = load(id);
        site.checkVersion(version);
        site.deactivate();
        return SiteView.of(sites.saveAndFlush(site));
    }

    public SiteView activate(UUID id, int version) {
        Site site = load(id);
        site.checkVersion(version);
        site.activate();
        return SiteView.of(sites.saveAndFlush(site));
    }

    private Site load(UUID id) {
        return sites.findById(id).orElseThrow(() -> new NotFoundException("Site", id));
    }
}
