package com.truncgil.isg.shared.api;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.NotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

class ProblemDetailsHandlerTest {

    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new FailingController())
            .setControllerAdvice(new ProblemDetailsHandler())
            .addFilters(new TraceIdFilter())
            .build();

    @Test
    void notFoundBecomesProblemDetailWithTraceId() throws Exception {
        mvc.perform(get("/not-found").header(TraceIdFilter.HEADER, "trace-abc-123"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(header().string(TraceIdFilter.HEADER, "trace-abc-123"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.code").value("NOT_FOUND"))
                .andExpect(jsonPath("$.traceId").value("trace-abc-123"));
    }

    @Test
    void businessRuleKeepsItsCode() throws Exception {
        mvc.perform(get("/rule"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("P1_NEEDS_TEMPORARY_MEASURE"))
                .andExpect(jsonPath("$.traceId").isNotEmpty());
    }

    @Test
    void unexpectedErrorHidesInternalDetails() throws Exception {
        mvc.perform(get("/boom"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
                .andExpect(content().string(not(containsString("db password"))));
    }

    @Test
    void validationErrorAlsoCarriesTraceId() throws Exception {
        mvc.perform(post("/validate").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.traceId").isNotEmpty());
    }

    @Test
    void invalidIncomingTraceIdIsReplaced() throws Exception {
        mvc.perform(get("/not-found").header(TraceIdFilter.HEADER, "bad id!"))
                .andExpect(header().string(TraceIdFilter.HEADER, not("bad id!")));
    }

    @RestController
    static class FailingController {

        @GetMapping("/not-found")
        void notFound() {
            throw new NotFoundException("Site", "42");
        }

        @GetMapping("/rule")
        void rule() {
            throw new BusinessRuleException("P1_NEEDS_TEMPORARY_MEASURE", "Temporary measure required");
        }

        @GetMapping("/boom")
        void boom() {
            throw new IllegalStateException("db password is wrong");
        }

        @PostMapping("/validate")
        void validate(@Valid @RequestBody NameRequest request) {
        }
    }

    record NameRequest(@NotBlank String name) {
    }
}
