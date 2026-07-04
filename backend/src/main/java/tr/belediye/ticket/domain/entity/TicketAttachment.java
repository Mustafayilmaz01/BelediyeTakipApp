package tr.belediye.ticket.domain.entity;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "ticket_attachments")
@Getter @Setter @NoArgsConstructor
public class TicketAttachment extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ticket_id", nullable = false)
    public Ticket ticket;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "uploaded_by", nullable = false)
    public User uploadedBy;

    @Column(name = "file_name", nullable = false, length = 255)
    public String fileName;

    @Column(name = "file_path", nullable = false, length = 500)
    public String filePath;

    @Column(name = "file_size")
    public Long fileSize;

    @Column(name = "mime_type", length = 100)
    public String mimeType;

    @Column(name = "uploaded_at", nullable = false, updatable = false)
    public LocalDateTime uploadedAt = LocalDateTime.now();

    public static java.util.List<TicketAttachment> findByTicket(Long ticketId) {
        return find("ticket.id = ?1 ORDER BY uploadedAt DESC", ticketId).list();
    }
}
