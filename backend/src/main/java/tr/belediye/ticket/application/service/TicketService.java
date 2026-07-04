package tr.belediye.ticket.application.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;
import tr.belediye.ticket.application.dto.*;
import tr.belediye.ticket.domain.entity.*;
import tr.belediye.ticket.domain.enums.Role;
import tr.belediye.ticket.domain.enums.TicketStatus;
import tr.belediye.ticket.infrastructure.email.EmailService;
import tr.belediye.ticket.infrastructure.security.CurrentUser;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@ApplicationScoped
public class TicketService {

    @Inject DtoMapper    mapper;
    @Inject CurrentUser  currentUser;
    @Inject EmailService emailService;

    private User loadCurrentUser() {
        Long id = currentUser.getId();
        if (id == null)
            throw new WebApplicationException("JWT userId null.", Response.Status.UNAUTHORIZED);
        User u = User.findById(id);
        if (u == null)
            throw new WebApplicationException("Kullanici bulunamadi. id=" + id, Response.Status.NOT_FOUND);
        return u;
    }

    public List<TicketResponse> getAll(TicketFilterRequest filter) {
        Long deptId = currentUser.isAdmin() ? null : currentUser.getDepartmentId();
        List<Ticket> tickets;
        if (deptId == null) {
            tickets = Ticket.listAll();
        } else {
            tickets = Ticket.findByDepartmentFiltered(
                    deptId,
                    filter != null ? filter.status         : null,
                    filter != null ? filter.priority       : null,
                    filter != null ? filter.assignedUserId : null,
                    filter != null ? filter.from           : null,
                    filter != null ? filter.to             : null);
        }
        return tickets.stream().map(mapper::toTicketResponse).collect(Collectors.toList());
    }

    public List<TicketResponse> getMyTickets() {
        Long userId = currentUser.getId();
        if (userId == null)
            throw new WebApplicationException("JWT userId null", Response.Status.UNAUTHORIZED);
        return Ticket.findByRequester(userId).stream()
                .map(mapper::toTicketResponse).collect(Collectors.toList());
    }

    public List<TicketResponse> getAssignedToMe() {
        Long userId = currentUser.getId();
        if (userId == null)
            throw new WebApplicationException("JWT userId null", Response.Status.UNAUTHORIZED);
        return Ticket.findByAssignedUser(userId).stream()
                .map(mapper::toTicketResponse).collect(Collectors.toList());
    }

    public TicketResponse getById(Long id) {
        Ticket t = findAndCheckAccess(id);
        return mapper.toTicketResponse(t, true);
    }

    @Transactional
    public TicketResponse create(CreateTicketRequest req) {
        User requester = loadCurrentUser();

        Department dept = Department.findById(req.departmentId);
        if (dept == null) throw notFound("Departman bulunamadi. id=" + req.departmentId);

        User assignee = User.findById(req.assignedUserId);
        if (assignee == null) throw notFound("Personel bulunamadi. id=" + req.assignedUserId);

        Ticket t       = new Ticket();
        t.title        = req.title;
        t.description  = req.description;
        t.priority     = req.priority;
        t.requester    = requester;
        t.assignedUser = assignee;
        t.department   = dept;
        t.status       = TicketStatus.ASSIGNED;
        t.persist();

        recordHistory(t, null, TicketStatus.ASSIGNED, requester, "Talep olusturuldu.");
        emailService.sendTicketAssigned(t);
        return mapper.toTicketResponse(t);
    }

    @Transactional
    public TicketResponse updateStatus(Long id, UpdateTicketStatusRequest req) {
        Ticket t   = findAndCheckAccess(id);
        User actor = loadCurrentUser();

        TicketStatus oldStatus = t.status;
        t.status    = req.status;
        t.updatedAt = LocalDateTime.now();
        if (req.closingNote != null && !req.closingNote.isBlank()) t.closingNote = req.closingNote;
        if (req.status == TicketStatus.DONE || req.status == TicketStatus.CANCELLED) t.closedAt = LocalDateTime.now();
        t.persist();
        recordHistory(t, oldStatus, req.status, actor, req.note);
        if (req.status == TicketStatus.DONE) emailService.sendTicketDone(t);
        return mapper.toTicketResponse(t, true);
    }

    @Transactional
    public CommentResponse addComment(Long ticketId, CreateCommentRequest req) {
        Ticket t   = findAndCheckAccess(ticketId);
        User actor = loadCurrentUser();
        TicketComment c = new TicketComment();
        c.ticket  = t; c.user = actor; c.comment = req.comment;
        c.persist();
        return mapper.toCommentResponse(c);
    }

    public DashboardStats getDashboard() {
        Long deptId = currentUser.getDepartmentId();
        DashboardStats stats = new DashboardStats();
        if (deptId != null) {
            stats.totalTickets      = Ticket.count("department.id = ?1", deptId);
            stats.waitingTickets    = Ticket.countByDepartmentAndStatus(deptId, TicketStatus.WAITING);
            stats.inProgressTickets = Ticket.countByDepartmentAndStatus(deptId, TicketStatus.IN_PROGRESS)
                                    + Ticket.countByDepartmentAndStatus(deptId, TicketStatus.ASSIGNED)
                                    + Ticket.countByDepartmentAndStatus(deptId, TicketStatus.TESTING);
            stats.doneTickets       = Ticket.countByDepartmentAndStatus(deptId, TicketStatus.DONE);
            stats.cancelledTickets  = Ticket.countByDepartmentAndStatus(deptId, TicketStatus.CANCELLED);
            stats.urgentTickets     = Ticket.count("department.id = ?1 AND priority = 'URGENT' AND status NOT IN ('DONE','CANCELLED')", deptId);
        } else {
            stats.totalTickets      = Ticket.count();
            stats.waitingTickets    = Ticket.count("status = 'WAITING'");
            stats.inProgressTickets = Ticket.count("status IN ('IN_PROGRESS','ASSIGNED','TESTING')");
            stats.doneTickets       = Ticket.count("status = 'DONE'");
            stats.cancelledTickets  = Ticket.count("status = 'CANCELLED'");
            stats.urgentTickets     = Ticket.count("priority = 'URGENT' AND status NOT IN ('DONE','CANCELLED')");
        }
        List<User> workers = deptId != null ? User.findWorkersByDepartment(deptId) : User.findAllActive();
        stats.workerStats = workers.stream()
                .filter(w -> w.role == Role.WORKER || w.role == Role.ADMIN)
                .map(w -> {
                    WorkerStats ws = new WorkerStats();
                    ws.userId = w.id; ws.fullName = w.fullName;
                    ws.activeCount = Ticket.count("assignedUser.id = ?1 AND status NOT IN ('DONE','CANCELLED')", w.id);
                    ws.doneCount   = Ticket.countByAssignedAndStatus(w.id);
                    return ws;
                }).collect(Collectors.toList());
        return stats;
    }

    // REQUESTER sadece kendi taleplerini görebilir (dept farketmez)
    // WORKER kendi departmanındaki tüm talepleri görebilir
    // ADMIN her şeyi görebilir
    private Ticket findAndCheckAccess(Long id) {
        Ticket t = Ticket.findById(id);
        if (t == null) throw notFound("Talep bulunamadi. id=" + id);

        Role role = currentUser.getRole();

        if (role == Role.ADMIN) return t;

        if (role == Role.REQUESTER) {
            Long userId = currentUser.getId();
            if (userId != null && t.requester != null && t.requester.id.equals(userId)) return t;
            throw new WebApplicationException("Bu talebe erisim yetkiniz yok.", Response.Status.FORBIDDEN);
        }

        if (role == Role.WORKER) {
            Long deptId = currentUser.getDepartmentId();
            if (deptId != null && t.department != null && t.department.id.equals(deptId)) return t;
            throw new WebApplicationException("Bu talebe erisim yetkiniz yok.", Response.Status.FORBIDDEN);
        }

        throw new WebApplicationException("Yetkisiz erisim.", Response.Status.FORBIDDEN);
    }

    private void recordHistory(Ticket t, TicketStatus oldStatus, TicketStatus newStatus, User actor, String note) {
        TicketHistory h = new TicketHistory();
        h.ticket = t; h.oldStatus = oldStatus; h.newStatus = newStatus; h.changedBy = actor; h.note = note;
        h.persist();
    }

    private WebApplicationException notFound(String msg) {
        return new WebApplicationException(msg, Response.Status.NOT_FOUND);
    }
}
