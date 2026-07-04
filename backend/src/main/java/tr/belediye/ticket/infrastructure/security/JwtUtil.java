package tr.belediye.ticket.infrastructure.security;

import io.smallrye.jwt.build.Jwt;
import jakarta.enterprise.context.ApplicationScoped;
import tr.belediye.ticket.domain.entity.User;

import java.time.Duration;
import java.util.Set;

@ApplicationScoped
public class JwtUtil {

    /**
     * Kullanıcı için JWT token üretir.
     * Claims: sub=username, role, userId, departmentId, fullName
     */
    public String generateToken(User user) {
        return Jwt.issuer("https://belediye-ticket.local")
                .subject(user.username)
                .groups(Set.of(user.role.name()))
                .claim("userId", user.id)
                .claim("fullName", user.fullName)
                .claim("email", user.email)
                .claim("departmentId", user.department != null ? user.department.id : null)
                .claim("role", user.role.name())
                .expiresIn(Duration.ofHours(24))
                .sign();
    }
}
