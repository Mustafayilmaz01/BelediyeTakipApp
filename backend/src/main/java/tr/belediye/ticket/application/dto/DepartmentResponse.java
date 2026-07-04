package tr.belediye.ticket.application.dto;
import java.time.LocalDateTime;

public class DepartmentResponse {
    public Long   id;
    public String name;
    public String code;
    public String description;
    public boolean active;
    public LocalDateTime createdAt;
}
