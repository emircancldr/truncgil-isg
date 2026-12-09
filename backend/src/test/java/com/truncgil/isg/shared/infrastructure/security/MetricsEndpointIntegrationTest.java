package com.truncgil.isg.shared.infrastructure.security;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.DemoProfileTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;

/** Prometheus scrapes with the static metrics token; users' access tokens do not open it. */
@DemoProfileTest
class MetricsEndpointIntegrationTest {

    @Autowired private MockMvc mvc;

    @Test
    void theScraperNeedsTheMetricsToken() throws Exception {
        mvc.perform(get(MetricsSecurityConfig.PATH)).andExpect(status().isUnauthorized());
        mvc.perform(get(MetricsSecurityConfig.PATH)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer wrong-token-0123456789abcdef"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get(MetricsSecurityConfig.PATH).header(HttpHeaders.AUTHORIZATION,
                        "Bearer " + DemoProfileTest.METRICS_TOKEN))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("isg_work_orders_open")))
                .andExpect(content().string(containsString("isg_work_orders_overdue")))
                .andExpect(content().string(containsString("isg_reports_submitted_total")))
                .andExpect(content().string(containsString("jvm_memory_used_bytes")));
    }
}
