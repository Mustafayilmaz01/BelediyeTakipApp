package tr.belediye.ticket.infrastructure.resource;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import tr.belediye.ticket.application.dto.*;
import tr.belediye.ticket.application.service.TicketService;
import tr.belediye.ticket.domain.enums.Priority;
import tr.belediye.ticket.domain.enums.TicketStatus;

import java.time.LocalDateTime;

@Path("/api/tickets")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TicketResource {

    @Inject TicketService ticketService;

    // Tüm talepler (filtreli)
    @GET
    @RolesAllowed({"ADMIN", "WORKER", "REQUESTER"})
    public Response getAll(
            @QueryParam("status")         String status,
            @QueryParam("priority")       String priority,
            @QueryParam("assignedUserId") Long   assignedUserId,
            @QueryParam("from")           String from,
            @QueryParam("to")             String to) {

        TicketFilterRequest filter = new TicketFilterRequest();
        filter.status         = status   != null ? TicketStatus.valueOf(status)   : null;
        filter.priority       = priority != null ? Priority.valueOf(priority)      : null;
        filter.assignedUserId = assignedUserId;
        filter.from           = from != null ? LocalDateTime.parse(from) : null;
        filter.to             = to   != null ? LocalDateTime.parse(to)   : null;

        return Response.ok(ticketService.getAll(filter)).build();
    }

    // Kendi taleplerim
    @GET
    @Path("/my")
    @RolesAllowed({"ADMIN", "WORKER", "REQUESTER"})
    public Response getMyTickets() {
        return Response.ok(ticketService.getMyTickets()).build();
    }

    // Bana atanan işler
    @GET
    @Path("/assigned-to-me")
    @RolesAllowed({"WORKER", "ADMIN"})
    public Response getAssignedToMe() {
        return Response.ok(ticketService.getAssignedToMe()).build();
    }

    // Tek talep detayı
    @GET
    @Path("/{id}")
    @RolesAllowed({"ADMIN", "WORKER", "REQUESTER"})
    public Response getById(@PathParam("id") Long id) {
        return Response.ok(ticketService.getById(id)).build();
    }

    // Yeni talep oluştur
    @POST
    @RolesAllowed({"REQUESTER", "ADMIN"})
    public Response create(@Valid CreateTicketRequest req) {
        return Response.status(Response.Status.CREATED)
                .entity(ticketService.create(req)).build();
    }

    // Durum güncelle
    @PATCH
    @Path("/{id}/status")
    @RolesAllowed({"WORKER", "ADMIN"})
    public Response updateStatus(@PathParam("id") Long id,
                                  @Valid UpdateTicketStatusRequest req) {
        return Response.ok(ticketService.updateStatus(id, req)).build();
    }

    // Yorum ekle
    @POST
    @Path("/{id}/comments")
    @RolesAllowed({"ADMIN", "WORKER", "REQUESTER"})
    public Response addComment(@PathParam("id") Long id,
                               @Valid CreateCommentRequest req) {
        return Response.status(Response.Status.CREATED)
                .entity(ticketService.addComment(id, req)).build();
    }

    // Dashboard istatistikleri
    @GET
    @Path("/dashboard/stats")
    @RolesAllowed({"ADMIN", "WORKER"})
    public Response getDashboard() {
        return Response.ok(ticketService.getDashboard()).build();
    }
}
