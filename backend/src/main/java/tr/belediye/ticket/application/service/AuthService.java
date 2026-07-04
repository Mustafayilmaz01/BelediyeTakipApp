package tr.belediye.ticket.application.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;
import org.mindrot.jbcrypt.BCrypt;
import tr.belediye.ticket.application.dto.DtoMapper;
import tr.belediye.ticket.application.dto.LoginRequest;
import tr.belediye.ticket.application.dto.LoginResponse;
import tr.belediye.ticket.domain.entity.User;
import tr.belediye.ticket.infrastructure.security.JwtUtil;

import java.time.LocalDateTime;

@ApplicationScoped
public class AuthService {

    @Inject JwtUtil   jwtUtil;
    @Inject DtoMapper mapper;

    @Transactional
    public LoginResponse login(LoginRequest req) {
        User user = User.findByUsername(req.username)
                .orElseThrow(() -> new WebApplicationException(
                        "Kullanıcı adı veya şifre hatalı.", Response.Status.UNAUTHORIZED));

        if (!BCrypt.checkpw(req.password, user.passwordHash)) {
            throw new WebApplicationException(
                    "Kullanıcı adı veya şifre hatalı.", Response.Status.UNAUTHORIZED);
        }

        // Departman kontrolü KALDIRILDI.
        // Kullanıcı hangi departmanda kayıtlıysa token'da o departman bilgisi gelir.
        // Login ekranında artık departman seçimi yok.

        user.lastLogin = LocalDateTime.now();
        user.persist();

        String token = jwtUtil.generateToken(user);
        return new LoginResponse(token, mapper.toUserResponse(user));
    }

    public static String hashPassword(String plain) {
        return BCrypt.hashpw(plain, BCrypt.gensalt(12));
    }
}
