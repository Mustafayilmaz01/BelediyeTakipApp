package tr.belediye.ticket.application.dto;

import jakarta.enterprise.context.ApplicationScoped;
import tr.belediye.ticket.domain.entity.*;

import java.util.List;
import java.util.stream.Collectors;

@ApplicationScoped
public class DtoMapper {

    public UserResponse toUserResponse(User u) {
        if (u == null) return null;
        UserResponse r = new UserResponse();
        r.id             = u.id;
        r.username       = u.username;
        r.fullName       = u.fullName;
        r.email          = u.email;
        r.role           = u.role.name();
        r.departmentId   = u.department != null ? u.department.id   : null;
        r.departmentName = u.department != null ? u.department.name : null;
        r.active         = u.active;
        r.createdAt      = u.createdAt;
        r.lastLogin      = u.lastLogin;
        return r;
    }

    public DepartmentResponse toDeptResponse(Department d) {
        if (d == null) return null;
        DepartmentResponse r = new DepartmentResponse();
        r.id          = d.id;
        r.name        = d.name;
        r.code        = d.code;
        r.description = d.description;
        r.active      = d.active;
        r.createdAt   = d.createdAt;
        return r;
    }

    public TicketResponse toTicketResponse(Ticket t) {
        return toTicketResponse(t, false);
    }

    public TicketResponse toTicketResponse(Ticket t, boolean includeRelations) {
        if (t == null) return null;
        TicketResponse r = new TicketResponse();
        r.id             = t.id;
        r.title          = t.title;
        r.description    = t.description;
        r.status         = t.status.name();
        r.priority       = t.priority.name();
        r.requester      = toUserResponse(t.requester);
        r.assignedUser   = toUserResponse(t.assignedUser);
        r.departmentId   = t.department != null ? t.department.id   : null;
        r.departmentName = t.department != null ? t.department.name : null;
        r.closingNote    = t.closingNote;
        r.createdAt      = t.createdAt;
        r.updatedAt      = t.updatedAt;
        r.closedAt       = t.closedAt;
        if (includeRelations) {
            r.comments    = t.comments    != null ? t.comments.stream().map(this::toCommentResponse).collect(Collectors.toList())    : List.of();
            r.history     = t.history     != null ? t.history.stream().map(this::toHistoryResponse).collect(Collectors.toList())     : List.of();
            r.attachments = t.attachments != null ? t.attachments.stream().map(this::toAttachmentResponse).collect(Collectors.toList()) : List.of();
        }
        return r;
    }

    public CommentResponse toCommentResponse(TicketComment c) {
        if (c == null) return null;
        CommentResponse r = new CommentResponse();
        r.id        = c.id;
        r.ticketId  = c.ticket != null ? c.ticket.id : null;
        r.user      = toUserResponse(c.user);
        r.comment   = c.comment;
        r.createdAt = c.createdAt;
        return r;
    }

    public HistoryResponse toHistoryResponse(TicketHistory h) {
        if (h == null) return null;
        HistoryResponse r = new HistoryResponse();
        r.id        = h.id;
        r.ticketId  = h.ticket != null ? h.ticket.id : null;
        r.oldStatus = h.oldStatus != null ? h.oldStatus.name() : null;
        r.newStatus = h.newStatus.name();
        r.changedBy = toUserResponse(h.changedBy);
        r.changedAt = h.changedAt;
        r.note      = h.note;
        return r;
    }

    public AttachmentResponse toAttachmentResponse(TicketAttachment a) {
        if (a == null) return null;
        AttachmentResponse r = new AttachmentResponse();
        r.id         = a.id;
        r.fileName   = a.fileName;
        r.fileSize   = a.fileSize;
        r.mimeType   = a.mimeType;
        r.uploadedAt = a.uploadedAt;
        r.uploadedBy = toUserResponse(a.uploadedBy);
        return r;
    }
}
