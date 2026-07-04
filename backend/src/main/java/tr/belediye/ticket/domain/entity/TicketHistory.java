package tr.belediye.ticket.domain.entity;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import tr.belediye.ticket.domain.enums.TicketStatus;

import java.time.LocalDateTime;

@Entity
@Table(name = "ticket_history")
@Getter @Setter @NoArgsConstructor
public class TicketHistory extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ticket_id", nullable = false)
    public Ticket ticket;

    @Enumerated(EnumType.STRING)
    @Column(name = "old_status", length = 30)
    public TicketStatus oldStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "new_status", nullable = false, length = 30)
    public TicketStatus newStatus;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "changed_by", nullable = false)
    public User changedBy;

    @Column(name = "changed_at", nullable = false, updatable = false)
    public LocalDateTime changedAt = LocalDateTime.now();

    @Column(columnDefinition = "TEXT")
    public String note;
}
