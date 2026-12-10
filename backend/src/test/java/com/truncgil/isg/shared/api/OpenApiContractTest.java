package com.truncgil.isg.shared.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

/**
 * The API contract v1 is frozen in {@code docs/api/openapi.yaml} (daily plan, day 10); web and
 * mobile clients are generated from it. Any change of the served contract fails this test until
 * the file is updated on purpose:
 * {@code OPENAPI_UPDATE=true ./gradlew test --tests '*OpenApiContractTest'}.
 */
@IntegrationTest
class OpenApiContractTest {

    private static final Path CONTRACT = Path.of("..", "docs", "api", "openapi.yaml");

    @Autowired private MockMvc mvc;

    @Test
    void servedContractMatchesTheFrozenFile() throws Exception {
        String served = mvc.perform(get("/v3/api-docs.yaml"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8)
                .replace("\r\n", "\n");
        if ("true".equals(System.getenv("OPENAPI_UPDATE"))) {
            Files.writeString(CONTRACT, served, StandardCharsets.UTF_8);
        }
        assertThat(frozen())
                .as("The API changed. Review the change, then run "
                        + "OPENAPI_UPDATE=true ./gradlew test --tests '*OpenApiContractTest' "
                        + "and commit docs/api/openapi.yaml.")
                .isEqualTo(served);
    }

    /**
     * Generated clients name their functions and hooks after operation ids. springdoc numbers
     * clashing method names ({@code get_7}) in bean order, which shifts when a controller is
     * added, so every operation names itself.
     */
    @Test
    void everyOperationHasItsOwnStableId() throws Exception {
        String served = mvc.perform(get("/v3/api-docs.yaml"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        List<String> ids = Pattern.compile("(?m)^ +operationId: (\\S+)$").matcher(served)
                .results().map(m -> m.group(1)).toList();

        assertThat(ids).isNotEmpty().doesNotHaveDuplicates()
                .noneMatch(id -> id.matches(".*_\\d+"));
    }

    private static String frozen() throws IOException {
        return Files.exists(CONTRACT)
                ? Files.readString(CONTRACT, StandardCharsets.UTF_8).replace("\r\n", "\n")
                : "";
    }
}
