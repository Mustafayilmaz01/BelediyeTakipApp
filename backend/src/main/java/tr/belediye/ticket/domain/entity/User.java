package tr.belediye.ticket.domain.entity;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import tr.belediye.ticket.domain.enums.Role;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor
public class User extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, unique = true, length = 50)
    public String username;

    @Column(name = "password_hash", nullable = false, length = 255)
    public String passwordHash;

    @Column(name = "full_name", nullable = false, length = 100)
    public String fullName;

    @Column(nullable = false, unique = true, length = 100)
    public String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public Role role;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    public Department department;

    @Column(nullable = false)
    public boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    public LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "last_login")
    public LocalDateTime lastLogin;

    // --- Statik sorgular ---

    public static Optional<User> findByUsername(String username) {
        return find("username = ?1 AND active = true", username).firstResultOptional();
    }

    public static List<User> findByDepartment(Long departmentId) {
        return find("department.id = ?1 AND active = true ORDER BY fullName", departmentId).list();
    }

    public static List<User> findWorkersByDepartment(Long departmentId) {
        return find("department.id = ?1 AND role = ?2 AND active = true ORDER BY fullName",
                departmentId, Role.WORKER).list();
    }

    public static List<User> findAllActive() {
        return find("active = true ORDER BY fullName").list();
    }
}
