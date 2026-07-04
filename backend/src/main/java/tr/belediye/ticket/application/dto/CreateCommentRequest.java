package tr.belediye.ticket.application.dto;
import jakarta.validation.constraints.NotBlank;

public class CreateCommentRequest {
    @NotBlank public String comment;
}
