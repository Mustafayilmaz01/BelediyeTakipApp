package tr.belediye.ticket.application.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import tr.belediye.ticket.domain.enums.Priority;

public class CreateTicketRequest {
    @NotBlank public String   title;
    public String             description;
    @NotNull  public Priority priority;
    @NotNull  public Long     assignedUserId;
    @NotNull  public Long     departmentId;
}
