package tr.belediye.ticket.infrastructure.resource;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import tr.belediye.ticket.application.dto.LoginRequest;
import tr.belediye.ticket.application.service.AuthService;

@Path("/api/auth")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuthResource {

    @Inject AuthService authService;

    @POST
    @Path("/login")
    public Response login(@Valid LoginRequest req) {
        return Response.ok(authService.login(req)).build();
    }
}
