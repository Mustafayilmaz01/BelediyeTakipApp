package tr.belediye.ticket.application.dto;
import tr.belediye.ticket.domain.enums.Priority;
import tr.belediye.ticket.domain.enums.TicketStatus;
import java.time.LocalDateTime;

public class TicketFilterRequest {
    public TicketStatus  status;
    public Priority      priority;
    public Long          assignedUserId;
    public LocalDateTime from;
    public LocalDateTime to;
}
