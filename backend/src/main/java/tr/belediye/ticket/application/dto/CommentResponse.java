package tr.belediye.ticket.application.dto;
import java.time.LocalDateTime;

public class CommentResponse {
    public Long          id;
    public Long          ticketId;
    public UserResponse  user;
    public String        comment;
    public LocalDateTime createdAt;
}
