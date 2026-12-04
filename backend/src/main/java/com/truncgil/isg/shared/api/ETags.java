package com.truncgil.isg.shared.api;

import java.net.URI;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * Optimistic locking over HTTP: a record is returned with {@code ETag: "<version>"} and changed
 * with {@code If-Match: "<version>"}. A missing header is answered with 428, a stale one with 409.
 */
public final class ETags {

    private ETags() {
    }

    public static String of(Integer version) {
        return "\"" + version + "\"";
    }

    /** 200 with the record and its ETag. */
    public static <T> ResponseEntity<T> ok(T body, Integer version) {
        return ResponseEntity.ok().eTag(of(version)).body(body);
    }

    /** 201 with the record, its ETag and its address relative to the current request. */
    public static <T> ResponseEntity<T> created(UUID id, T body, Integer version) {
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(id).toUri();
        return ResponseEntity.created(location).eTag(of(version)).body(body);
    }

    /** Reads the version from an {@code If-Match} header such as {@code "3"} or {@code W/"3"}. */
    public static int version(String ifMatch) {
        if (ifMatch == null || ifMatch.isBlank()) {
            throw new ResponseStatusException(HttpStatus.PRECONDITION_REQUIRED,
                    "Send the ETag of the record in the If-Match header.");
        }
        String value = ifMatch.strip();
        if (value.startsWith("W/")) {
            value = value.substring(2);
        }
        value = value.replace("\"", "");
        try {
            return Integer.parseInt(value);
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "The If-Match header must hold an ETag returned by this API.");
        }
    }
}
