package tr.belediye.ticket.application.dto;
import java.time.LocalDateTime;
import java.util.List;

public class TicketResponse {
    public Long          id;
    public String        title;
    public String        description;
    public String        status;
    public String        priority;
    public UserResponse  requester;
    public UserResponse  assignedUser;
    public Long          departmentId;
    public String        departmentName;
    public String        closingNote;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
    public LocalDateTime closedAt;
    public List<CommentResponse>    comments;
    public List<HistoryResponse>    history;
    public List<AttachmentResponse> attachments;
}
