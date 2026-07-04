package tr.belediye.ticket.application.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class LoginRequest {
    @NotBlank public String username;
    @NotBlank public String password;
    @NotNull  public Long   departmentId;
}
