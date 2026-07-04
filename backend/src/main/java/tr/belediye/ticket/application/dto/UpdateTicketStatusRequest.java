package tr.belediye.ticket.application.dto;
import jakarta.validation.constraints.NotNull;
import tr.belediye.ticket.domain.enums.TicketStatus;

public class UpdateTicketStatusRequest {
    @NotNull public TicketStatus status;
    public String                note;
    public String                closingNote;
}
