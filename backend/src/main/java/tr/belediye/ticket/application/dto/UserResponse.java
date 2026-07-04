package tr.belediye.ticket.application.dto;
import java.time.LocalDateTime;

public class UserResponse {
    public Long   id;
    public String username;
    public String fullName;
    public String email;
    public String role;
    public Long   departmentId;
    public String departmentName;
    public boolean active;
    public LocalDateTime createdAt;
    public LocalDateTime lastLogin;
}
