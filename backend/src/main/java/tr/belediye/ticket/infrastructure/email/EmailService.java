package tr.belediye.ticket.infrastructure.email;

import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.jboss.logging.Logger;
import tr.belediye.ticket.domain.entity.Ticket;

@ApplicationScoped
public class EmailService {

    private static final Logger LOG = Logger.getLogger(EmailService.class);

    @Inject
    Mailer mailer;

    public void sendTicketAssigned(Ticket t) {
        try {
            if (t.assignedUser == null || t.assignedUser.email == null) return;

            String subject = String.format("[Talep #%d] Yeni İş Talebi Atandı: %s", t.id, t.title);
            String body = String.format("""
                    Sayın %s,

                    Size yeni bir iş talebi atanmıştır.

                    Talep No   : #%d
                    Başlık     : %s
                    Öncelik    : %s
                    Açıklama   : %s
                    Talep Eden : %s

                    Sisteme giriş yaparak talebi inceleyebilirsiniz.

                    Belediye İş Takip Sistemi
                    """,
                    t.assignedUser.fullName,
                    t.id, t.title,
                    t.priority.name(),
                    t.description != null ? t.description : "-",
                    t.requester.fullName
            );

            mailer.send(Mail.withText(t.assignedUser.email, subject, body));
        } catch (Exception e) {
            LOG.warnf("E-posta gönderilemedi (atama): ticketId=%d, hata=%s", t.id, e.getMessage());
        }
    }

    public void sendTicketDone(Ticket t) {
        try {
            if (t.requester == null || t.requester.email == null) return;

            String subject = String.format("[Talep #%d] Talebiniz Tamamlandı: %s", t.id, t.title);
            String body = String.format("""
                    Sayın %s,

                    Talebiniz başarıyla tamamlanmıştır.

                    Talep No        : #%d
                    Başlık          : %s
                    İşleyen Personel: %s
                    Kapanış Notu    : %s

                    Sisteme giriş yaparak detayları inceleyebilirsiniz.

                    Belediye İş Takip Sistemi
                    """,
                    t.requester.fullName,
                    t.id, t.title,
                    t.assignedUser != null ? t.assignedUser.fullName : "-",
                    t.closingNote  != null ? t.closingNote : "-"
            );

            mailer.send(Mail.withText(t.requester.email, subject, body));
        } catch (Exception e) {
            LOG.warnf("E-posta gönderilemedi (tamamlama): ticketId=%d, hata=%s", t.id, e.getMessage());
        }
    }
}
