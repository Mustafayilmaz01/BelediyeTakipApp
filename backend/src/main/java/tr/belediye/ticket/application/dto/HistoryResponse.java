package tr.belediye.ticket.application.dto;
import java.time.LocalDateTime;

public class HistoryResponse {
    public Long          id;
    public Long          ticketId;
    public String        oldStatus;
    public String        newStatus;
    public UserResponse  changedBy;
    public LocalDateTime changedAt;
    public String        note;
}
