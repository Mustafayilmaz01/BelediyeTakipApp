package tr.belediye.ticket.application.dto;
import java.time.LocalDateTime;

public class AttachmentResponse {
    public Long          id;
    public String        fileName;
    public Long          fileSize;
    public String        mimeType;
    public LocalDateTime uploadedAt;
    public UserResponse  uploadedBy;
}
