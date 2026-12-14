package com.truncgil.isg.testsupport;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.shared.domain.GeoJson;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.MemberRole;
import com.truncgil.isg.user.domain.UnitMember;
import com.truncgil.isg.user.domain.UnitMemberRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

/**
 * The cast of the workflow tests: a reporter, an OHS specialist, a unit with its manager and a
 * staff member, and a site to report in. Commands are sent with the ETag the caller last saw.
 */
public abstract class WorkflowTestSupport extends MediaTestSupport {

    @Autowired protected UnitMemberRepository unitMembers;
    @Autowired private SiteRepository sites;

    protected AppUser reporter;
    protected AppUser specialist;
    protected AppUser manager;
    protected AppUser staff;
    protected Unit unit;
    private double baseLon;

    protected void createCast() {
        reporter = createUser("EMPLOYEE");
        specialist = createUser("EMPLOYEE", "OHS_SPECIALIST");
        unit = createUnit();
        manager = member(unit, MemberRole.MANAGER);
        staff = member(unit, MemberRole.STAFF);
        baseLon = TestSites.nextLongitude();
        Site site = new Site(unique("S"), "Tesis");
        double lat = 41;
        site.defineBoundary(new GeoJson.MultiPolygonShape("MultiPolygon", List.of(List.of(List.of(
                List.of(baseLon, lat), List.of(baseLon + 0.01, lat),
                List.of(baseLon + 0.01, lat + 0.01), List.of(baseLon, lat + 0.01),
                List.of(baseLon, lat))))).toJts());
        sites.save(site);
    }

    /** A longitude inside the test site, for reports sent by the tests themselves. */
    protected double siteLongitude() {
        return baseLon + 0.005;
    }

    protected AppUser member(Unit memberOf, MemberRole role) {
        AppUser user = createUser("EMPLOYEE");
        unitMembers.save(new UnitMember(memberOf.getId(), user, role, null, Instant.now()));
        return user;
    }

    /** A report sent by the reporter and opened for review by the specialist. */
    protected String reviewedReport() throws Exception {
        MvcResult created = mvc.perform(post("/api/v1/reports").with(as(reporter))
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"type":"UNSAFE_ACT","description":"Açık kablo","source":"WEB",
                                 "position":{"type":"Point","coordinates":[%s,41.005]}}"""
                                .formatted(siteLongitude())))
                .andExpect(status().isCreated()).andReturn();
        String id = read(created, "$.id");
        command(specialist, "/api/v1/reports/" + id + "/review", "\"0\"", null)
                .andExpect(status().isOk());
        return id;
    }

    /** Converts a reviewed report into a P2 work order for the unit; returns its id. */
    protected String workOrderFrom(String reportId) throws Exception {
        MvcResult result = command(specialist, "/api/v1/reports/" + reportId + "/convert",
                etag(get("/api/v1/reports/" + reportId), specialist), """
                        {"title":"Açık kablo","unitId":"%s","priority":"P2"}"""
                        .formatted(unit.getId()))
                .andExpect(status().isOk()).andReturn();
        return read(result, "$.workOrder.id");
    }

    protected ResultActions workOrderCommand(AppUser user, String workOrderId, String command,
            String body) throws Exception {
        String path = "/api/v1/work-orders/" + workOrderId;
        return command(user, path + "/" + command, etag(get(path), specialist), body);
    }

    protected ResultActions command(AppUser user, String path, String ifMatch, String body)
            throws Exception {
        var request = post(path).with(as(user)).header(HttpHeaders.IF_MATCH, ifMatch);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        return mvc.perform(request);
    }

    protected String etag(
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
            AppUser user) throws Exception {
        return mvc.perform(request.with(as(user))).andExpect(status().isOk())
                .andReturn().getResponse().getHeader(HttpHeaders.ETAG);
    }

    protected UUID evidencePhoto(AppUser user) throws Exception {
        return upload(user, "image/jpeg", TestMedia.phonePhoto(64, 48, 1), "EVIDENCE");
    }
}
