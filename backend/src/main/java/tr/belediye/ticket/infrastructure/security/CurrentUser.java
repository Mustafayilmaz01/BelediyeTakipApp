package tr.belediye.ticket.infrastructure.security;

import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.jwt.JsonWebToken;
import tr.belediye.ticket.domain.enums.Role;

@RequestScoped
public class CurrentUser {

    @Inject
    JsonWebToken jwt;

    public Long getId() {
        try {
            Object claim = jwt.getClaim("userId");
            if (claim == null) return null;
            if (claim instanceof Number n) return n.longValue();
            // JSON-P olarak gelebilir
            return Long.parseLong(claim.toString());
        } catch (Exception e) {
            return null;
        }
    }

    public String getUsername() {
        return jwt.getSubject();
    }

    public String getFullName() {
        return jwt.getClaim("fullName");
    }

    public Long getDepartmentId() {
        try {
            Object claim = jwt.getClaim("departmentId");
            if (claim == null) return null;
            if (claim instanceof Number n) return n.longValue();
            return Long.parseLong(claim.toString());
        } catch (Exception e) {
            return null;
        }
    }

    public Role getRole() {
        try {
            String r = jwt.getClaim("role");
            return r != null ? Role.valueOf(r) : null;
        } catch (Exception e) {
            return null;
        }
    }

    public boolean isAdmin() {
        return Role.ADMIN.equals(getRole());
    }

    public boolean isWorker() {
        return Role.WORKER.equals(getRole());
    }
}
