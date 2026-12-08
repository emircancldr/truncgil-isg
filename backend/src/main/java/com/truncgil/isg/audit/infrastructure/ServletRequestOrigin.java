package com.truncgil.isg.audit.infrastructure;

import com.truncgil.isg.audit.application.RequestOrigin;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Optional;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Client address of the current servlet request. Behind a reverse proxy the address is right
 * only when {@code server.forward-headers-strategy} trusts the proxy's forwarded headers.
 */
@Component
class ServletRequestOrigin implements RequestOrigin {

    static final int MAX_USER_AGENT = 300;

    @Override
    public Optional<Origin> current() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes a)) {
            return Optional.empty();
        }
        HttpServletRequest request = a.getRequest();
        String agent = request.getHeader(HttpHeaders.USER_AGENT);
        if (agent != null && agent.length() > MAX_USER_AGENT) {
            agent = agent.substring(0, MAX_USER_AGENT);
        }
        return Optional.of(new Origin(request.getRemoteAddr(), agent));
    }
}
