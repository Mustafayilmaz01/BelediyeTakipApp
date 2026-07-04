package tr.belediye.ticket.application.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;
import tr.belediye.ticket.application.dto.*;
import tr.belediye.ticket.domain.entity.Department;
import tr.belediye.ticket.domain.entity.User;

import java.util.List;
import java.util.stream.Collectors;

@ApplicationScoped
public class UserService {

    @Inject DtoMapper mapper;

    public List<UserResponse> getAll() {
        return User.findAllActive().stream()
                .map(mapper::toUserResponse).collect(Collectors.toList());
    }

    public List<UserResponse> getByDepartment(Long deptId) {
        return User.findByDepartment(deptId).stream()
                .map(mapper::toUserResponse).collect(Collectors.toList());
    }

    public List<UserResponse> getWorkersByDepartment(Long deptId) {
        return User.findWorkersByDepartment(deptId).stream()
                .map(mapper::toUserResponse).collect(Collectors.toList());
    }

    public UserResponse getById(Long id) {
        User u = User.findById(id);
        if (u == null) throw new WebApplicationException(
                "Kullanici bulunamadi", Response.Status.NOT_FOUND);
        return mapper.toUserResponse(u);
    }

    @Transactional
    public UserResponse create(CreateUserRequest req) {
        // Manuel validasyon -- @Valid kullanmiyoruz
        if (req.username == null || req.username.isBlank())
            throw new WebApplicationException("Kullanici adi bos olamaz.", Response.Status.BAD_REQUEST);
        if (req.fullName == null || req.fullName.isBlank())
            throw new WebApplicationException("Ad soyad bos olamaz.", Response.Status.BAD_REQUEST);
        if (req.password == null || req.password.length() < 6)
            throw new WebApplicationException("Sifre en az 6 karakter olmalidir.", Response.Status.BAD_REQUEST);
        if (req.role == null)
            throw new WebApplicationException("Rol secilmedi.", Response.Status.BAD_REQUEST);
        if (req.departmentId == null)
            throw new WebApplicationException("Departman secilmedi.", Response.Status.BAD_REQUEST);

        if (User.findByUsername(req.username.trim()).isPresent())
            throw new WebApplicationException(
                    "Bu kullanici adi zaten kullanımda: " + req.username,
                    Response.Status.CONFLICT);

        Department dept = Department.findById(req.departmentId);
        if (dept == null)
            throw new WebApplicationException("Departman bulunamadi.", Response.Status.NOT_FOUND);

        User u = new User();
        u.username     = req.username.trim();
        u.passwordHash = AuthService.hashPassword(req.password);
        u.fullName     = req.fullName.trim();
        u.email        = (req.email != null && !req.email.isBlank()) ? req.email.trim() : null;
        u.role         = req.role;
        u.department   = dept;
        u.persist();

        return mapper.toUserResponse(u);
    }

    @Transactional
    public UserResponse update(Long id, UpdateUserRequest req) {
        User u = User.findById(id);
        if (u == null) throw new WebApplicationException(
                "Kullanici bulunamadi", Response.Status.NOT_FOUND);

        if (req.fullName != null && !req.fullName.isBlank())
            u.fullName = req.fullName.trim();

        if (req.email != null)
            u.email = req.email.isBlank() ? null : req.email.trim();

        if (req.role != null)
            u.role = req.role;

        if (req.active != null)
            u.active = req.active;

        // Sifre: dolu ise guncelle, bos birakilirsa dokunma
        if (req.password != null && !req.password.isBlank()) {
            if (req.password.length() < 6)
                throw new WebApplicationException(
                        "Sifre en az 6 karakter olmalidir.", Response.Status.BAD_REQUEST);
            u.passwordHash = AuthService.hashPassword(req.password);
        }

        // Departman guncelleme -- calismiyor sorununu coz
        if (req.departmentId != null) {
            Department dept = Department.findById(req.departmentId);
            if (dept == null)
                throw new WebApplicationException(
                        "Departman bulunamadi. id=" + req.departmentId,
                        Response.Status.NOT_FOUND);
            u.department = dept;
        }

        u.persist();
        return mapper.toUserResponse(u);
    }

    @Transactional
    public void delete(Long id) {
        User u = User.findById(id);
        if (u == null) throw new WebApplicationException(
                "Kullanici bulunamadi", Response.Status.NOT_FOUND);
        u.active = false; // soft delete
        u.persist();
    }
}
