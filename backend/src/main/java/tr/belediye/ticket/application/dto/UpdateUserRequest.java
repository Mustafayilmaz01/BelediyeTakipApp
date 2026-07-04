package tr.belediye.ticket.application.dto;

import tr.belediye.ticket.domain.enums.Role;

// Hicbir alan zorunlu degil -- sadece gonderilenler guncellenir
public class UpdateUserRequest {
    public String  fullName;
    public String  email;
    public Role    role;
    public Long    departmentId;
    public Boolean active;
    public String  password;   // bos birakilirsa degismez
}
