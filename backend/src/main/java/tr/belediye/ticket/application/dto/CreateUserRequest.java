package tr.belediye.ticket.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import tr.belediye.ticket.domain.enums.Role;

// @Valid annotation icin minimum kisitlar -- detay validasyon UserService'de
public class CreateUserRequest {
    @NotBlank public String username;
    @NotBlank public String password;   // min 6 kontrol UserService'de
    @NotBlank public String fullName;
    public String email;                // opsiyonel
    @NotNull  public Role   role;
    @NotNull  public Long   departmentId;
}
