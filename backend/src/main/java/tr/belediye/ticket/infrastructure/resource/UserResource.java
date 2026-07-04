package tr.belediye.ticket.infrastructure.resource;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import tr.belediye.ticket.application.dto.CreateUserRequest;
import tr.belediye.ticket.application.dto.UpdateUserRequest;
import tr.belediye.ticket.application.service.UserService;

@Path("/api/users")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class UserResource {

    @Inject UserService userService;

    @GET
    @RolesAllowed("ADMIN")
    public Response getAll() {
        return Response.ok(userService.getAll()).build();
    }

    @GET
    @Path("/department/{deptId}")
    @RolesAllowed({"ADMIN", "WORKER"})
    public Response getByDepartment(@PathParam("deptId") Long deptId) {
        return Response.ok(userService.getByDepartment(deptId)).build();
    }

    @GET
    @Path("/workers/department/{deptId}")
    @RolesAllowed({"ADMIN", "WORKER", "REQUESTER"})
    public Response getWorkersByDepartment(@PathParam("deptId") Long deptId) {
        return Response.ok(userService.getWorkersByDepartment(deptId)).build();
    }

    @GET
    @Path("/{id}")
    @RolesAllowed("ADMIN")
    public Response getById(@PathParam("id") Long id) {
        return Response.ok(userService.getById(id)).build();
    }

    // @Valid KALDIRILDI -- validation UserService icinde yapiliyor
    @POST
    @RolesAllowed("ADMIN")
    public Response create(CreateUserRequest req) {
        return Response.status(Response.Status.CREATED)
                .entity(userService.create(req)).build();
    }

    // @Valid KALDIRILDI -- partial update, hicbir alan zorunlu degil
    @PUT
    @Path("/{id}")
    @RolesAllowed("ADMIN")
    public Response update(@PathParam("id") Long id, UpdateUserRequest req) {
        return Response.ok(userService.update(id, req)).build();
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed("ADMIN")
    public Response delete(@PathParam("id") Long id) {
        userService.delete(id);
        return Response.noContent().build();
    }
}
