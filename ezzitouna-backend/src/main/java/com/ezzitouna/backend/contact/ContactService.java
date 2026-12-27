package com.ezzitouna.backend.contact;

import com.ezzitouna.backend.notification.NotificationService;
import com.ezzitouna.backend.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class ContactService {

    private static final Pattern EMAIL = Pattern.compile("^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+$");
    private static final Pattern PHONE = Pattern.compile("^(\\+216|00216)?[2-9]\\d{7}$");

    /** Anti-spam : messages max par téléphone / email en 1 heure */
    private static final int MAX_PER_HOUR = 3;

    private final ContactMessageRepository repository;
    private final NotificationService notifications;
    private final UserRepository userRepository;
    private final MailService mailService;

    public ContactService(
            ContactMessageRepository repository,
            NotificationService notifications,
            UserRepository userRepository,
            MailService mailService
    ) {
        this.repository = repository;
        this.notifications = notifications;
        this.userRepository = userRepository;
        this.mailService = mailService;
    }


    @Transactional
    public ContactMessage create(Map<String, String> body) {

        String name = trim(body.get("name"));
        String email = trim(body.get("email"));
        String phone = body.get("phone") == null ? null : body.get("phone").replaceAll("[\\s.\\-()]", "");
        String subject = trim(body.get("subject"));
        String message = trim(body.get("message"));

        if (phone != null && phone.isEmpty()) phone = null;

        if (name == null || name.length() < 2) {
            throw new RuntimeException("Indiquez votre nom.");
        }
        if (email == null && phone == null) {
            throw new RuntimeException("Indiquez un email ou un téléphone pour qu'on puisse vous répondre.");
        }
        if (email != null && !EMAIL.matcher(email).matches()) {
            throw new RuntimeException("Adresse email invalide.");
        }
        if (phone != null && !PHONE.matcher(phone).matches()) {
            throw new RuntimeException("Numéro de téléphone invalide (8 chiffres).");
        }
        if (message == null || message.length() < 5) {
            throw new RuntimeException("Votre message est trop court.");
        }
        if (message.length() > 3000) {
            throw new RuntimeException("Votre message est trop long (3000 caractères maximum).");
        }

        LocalDateTime hourAgo = LocalDateTime.now().minusHours(1);
        if ((phone != null && repository.countByPhoneAndCreatedAtAfter(phone, hourAgo) >= MAX_PER_HOUR)
                || (email != null && repository.countByEmailIgnoreCaseAndCreatedAtAfter(email, hourAgo) >= MAX_PER_HOUR)) {
            throw new RuntimeException("Vous avez déjà envoyé plusieurs messages. Nous vous répondrons très vite.");
        }

        ContactMessage m = new ContactMessage();
        m.setName(name.length() > 120 ? name.substring(0, 120) : name);
        m.setEmail(email);
        m.setPhone(phone);
        m.setSubject(subject == null ? null : (subject.length() > 160 ? subject.substring(0, 160) : subject));
        m.setMessage(message);
        m.setRead(false);

        ContactMessage saved = repository.save(m);

        notifications.notify(
                "NEW_MESSAGE",
                "Nouveau message de " + saved.getName(),
                saved.getSubject() != null ? saved.getSubject() : saved.getMessage(),
                "/messages"
        );

        return saved;
    }


    @Transactional(readOnly = true)
    public List<ContactMessage> all() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public long unreadCount() {
        return repository.countByReadFalse();
    }

    @Transactional
    public ContactMessage markRead(Long id, boolean read) {

        ContactMessage m = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Message introuvable."));

        m.setRead(read);
        m.setHandledBy(read ? currentUsername() : null);

        return repository.save(m);
    }

    /**
     * Répond au client : la réponse est enregistrée tout de suite,
     * l'email part en arrière-plan (statut ENVOI puis ENVOYE / ECHEC).
     */
    @Transactional
    public ContactMessage reply(Long id, String text) {

        ContactMessage m = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Message introuvable."));

        String reply = trim(text);

        if (reply == null || reply.length() < 2) {
            throw new RuntimeException("Écrivez votre réponse.");
        }
        if (reply.length() > 3000) {
            throw new RuntimeException("Réponse trop longue (3000 caractères maximum).");
        }
        if (m.getEmail() == null || m.getEmail().isBlank()) {
            throw new RuntimeException("Ce client n'a pas laissé d'email : répondez par téléphone ou WhatsApp.");
        }

        String admin = currentUsername();

        m.setReply(reply);
        m.setRepliedAt(LocalDateTime.now());
        m.setRepliedBy(admin);
        m.setRead(true);
        m.setHandledBy(admin);
        m.setMailError(null);

        boolean configured = mailService.isConfigured();
        m.setMailStatus(configured ? "ENVOI" : "NON_CONFIGURE");

        ContactMessage saved = repository.save(m);

        if (configured) {
            Long msgId = saved.getId();
            String to = saved.getEmail(), name = saved.getName(), subject = saved.getSubject(), original = saved.getMessage();
            // L'email part seulement après l'enregistrement en base
            org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                    new org.springframework.transaction.support.TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            mailService.sendReplyAsync(msgId, to, name, subject, original, reply, admin);
                        }
                    });
        }

        return saved;
    }

    public java.util.Map<String, Object> mailStatus() {
        java.util.Map<String, Object> map = new java.util.HashMap<>();
        map.put("configured", mailService.isConfigured());
        map.put("from", mailService.fromAddress());
        return map;
    }

    @Transactional
    public void delete(Long id) {

        if (!repository.existsById(id)) {
            throw new RuntimeException("Message introuvable.");
        }

        repository.deleteById(id);
    }


    private String currentUsername() {

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        if (auth == null) return null;

        return userRepository.findByEmail(auth.getName())
                .map(u -> u.getUsername())
                .orElse(auth.getName());
    }

    private static String trim(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
