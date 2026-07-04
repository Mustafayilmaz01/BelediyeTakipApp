package tr.belediye.ticket.domain.entity;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "departments")
@Getter @Setter @NoArgsConstructor
public class Department extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, length = 100)
    public String name;

    @Column(nullable = false, length = 20, unique = true)
    public String code;

    @Column(columnDefinition = "TEXT")
    public String description;

    @Column(nullable = false)
    public boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    public LocalDateTime createdAt = LocalDateTime.now();

    @OneToMany(mappedBy = "department", fetch = FetchType.LAZY)
    public List<User> users;

    public static List<Department> findAllActive() {
        return find("active = true ORDER BY name").list();
    }

    public static Department findByCode(String code) {
        return find("code", code).firstResult();
    }
}
