package tr.belediye.ticket.infrastructure.resource;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import tr.belediye.ticket.application.dto.CreateDepartmentRequest;
import tr.belediye.ticket.application.dto.DepartmentResponse;
import tr.belediye.ticket.application.dto.DtoMapper;
import tr.belediye.ticket.domain.entity.Department;
import tr.belediye.ticket.domain.entity.Ticket;

import java.util.List;
import java.util.stream.Collectors;

@Path("/api/departments")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class DepartmentResource {

    @Inject DtoMapper mapper;

    @GET
    public List<DepartmentResponse> getAll() {
        return Department.listAll().stream()
                .map(d -> mapper.toDeptResponse((Department) d))
                .collect(Collectors.toList());
    }

    @GET
    @Path("/{id}")
    public DepartmentResponse getById(@PathParam("id") Long id) {
        Department d = Department.findById(id);
        if (d == null) throw new WebApplicationException("Departman bulunamadı", Response.Status.NOT_FOUND);
        return mapper.toDeptResponse(d);
    }

    @POST
    @RolesAllowed("ADMIN")
    @Transactional
    public Response create(CreateDepartmentRequest req) {
        if (req.name == null || req.name.isBlank())
            throw new WebApplicationException("Departman adı boş olamaz", Response.Status.BAD_REQUEST);

        Department d = new Department();
        d.name        = req.name.trim();
        d.code        = req.code  != null ? req.code.trim()  : null;
        d.description = req.description != null ? req.description.trim() : null;
        d.persist();
        return Response.status(Response.Status.CREATED).entity(mapper.toDeptResponse(d)).build();
    }

    @PUT
    @Path("/{id}")
    @RolesAllowed("ADMIN")
    @Transactional
    public DepartmentResponse update(@PathParam("id") Long id, CreateDepartmentRequest req) {
        Department d = Department.findById(id);
        if (d == null) throw new WebApplicationException("Departman bulunamadı", Response.Status.NOT_FOUND);
        if (req.name == null || req.name.isBlank())
            throw new WebApplicationException("Departman adı boş olamaz", Response.Status.BAD_REQUEST);

        d.name        = req.name.trim();
        d.code        = req.code  != null ? req.code.trim()  : d.code;
        d.description = req.description != null ? req.description.trim() : d.description;
        d.persist();
        return mapper.toDeptResponse(d);
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed("ADMIN")
    @Transactional
    public Response delete(@PathParam("id") Long id) {
        Department d = Department.findById(id);
        if (d == null) throw new WebApplicationException("Departman bulunamadı", Response.Status.NOT_FOUND);

        long ticketCount = Ticket.count("department.id", id);
        if (ticketCount > 0) {
            throw new WebApplicationException(
                "Bu departmana ait " + ticketCount + " talep var. Önce talepleri taşıyın.",
                Response.Status.CONFLICT
            );
        }
        d.delete();
        return Response.noContent().build();
    }
}
