package tr.belediye.ticket.domain.entity;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import io.quarkus.panache.common.Parameters;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import tr.belediye.ticket.domain.enums.Priority;
import tr.belediye.ticket.domain.enums.TicketStatus;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "tickets")
@Getter @Setter @NoArgsConstructor
public class Ticket extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, length = 200)
    public String title;

    @Column(columnDefinition = "TEXT")
    public String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    public TicketStatus status = TicketStatus.WAITING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public Priority priority = Priority.MEDIUM;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requester_id", nullable = false)
    public User requester;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_user_id")
    public User assignedUser;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id", nullable = false)
    public Department department;

    @Column(name = "closing_note", columnDefinition = "TEXT")
    public String closingNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    public LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();

    @Column(name = "closed_at")
    public LocalDateTime closedAt;

    @OneToMany(mappedBy = "ticket", fetch = FetchType.LAZY,
               cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt DESC")
    public List<TicketComment> comments;

    @OneToMany(mappedBy = "ticket", fetch = FetchType.LAZY,
               cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("changedAt ASC")
    public List<TicketHistory> history;

    @OneToMany(mappedBy = "ticket", fetch = FetchType.LAZY,
               cascade = CascadeType.ALL, orphanRemoval = true)
    public List<TicketAttachment> attachments;

    // --- Statik sorgular ---

    public static List<Ticket> findByDepartment(Long deptId) {
        return find("department.id = ?1 ORDER BY createdAt DESC", deptId).list();
    }

    public static List<Ticket> findByRequester(Long userId) {
        return find("requester.id = ?1 ORDER BY createdAt DESC", userId).list();
    }

    public static List<Ticket> findByAssignedUser(Long userId) {
        return find("assignedUser.id = ?1 ORDER BY createdAt DESC", userId).list();
    }

    public static List<Ticket> findByDepartmentAndStatus(Long deptId, TicketStatus status) {
        return find("department.id = ?1 AND status = ?2 ORDER BY createdAt DESC",
                deptId, status).list();
    }

    public static long countByAssignedAndStatus(Long userId) {
        return count("assignedUser.id = ?1 AND status = 'DONE'", userId);
    }

    public static long countByDepartmentAndStatus(Long deptId, TicketStatus status) {
        return count("department.id = ?1 AND status = ?2", deptId, status);
    }

    public static List<Ticket> findByDepartmentFiltered(
            Long deptId, TicketStatus status, Priority priority,
            Long assignedUserId, LocalDateTime from, LocalDateTime to) {

        StringBuilder query = new StringBuilder("department.id = :deptId");
        Parameters params = Parameters.with("deptId", deptId);

        if (status != null) {
            query.append(" AND status = :status");
            params.and("status", status);
        }
        if (priority != null) {
            query.append(" AND priority = :priority");
            params.and("priority", priority);
        }
        if (assignedUserId != null) {
            query.append(" AND assignedUser.id = :assignedUserId");
            params.and("assignedUserId", assignedUserId);
        }
        if (from != null) {
            query.append(" AND createdAt >= :from");
            params.and("from", from);
        }
        if (to != null) {
            query.append(" AND createdAt <= :to");
            params.and("to", to);
        }
        query.append(" ORDER BY createdAt DESC");

        return find(query.toString(), params).list();
    }
}
