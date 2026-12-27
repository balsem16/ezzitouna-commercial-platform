package com.ezzitouna.backend.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) {
        this.repository = repository;
    }

    /**
     * Crée une notification. Une erreur ici ne doit jamais
     * faire échouer l'action principale (commande, avis...).
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void notify(String type, String title, String message, String link) {

        try {
            Notification n = new Notification();
            n.setType(type);
            n.setTitle(cut(title, 200));
            n.setMessage(cut(message, 1000));
            n.setLink(link);
            repository.save(n);
        } catch (Exception e) {
            log.warn("Notification non enregistrée : {}", e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<Notification> latest(int limit) {

        return repository.findByOrderByIdDesc(PageRequest.of(0, Math.max(1, Math.min(limit, 100))));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> summary(Long lastSeenId) {

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("latestId", repository.findMaxId());
        m.put("unread", repository.countByIdGreaterThan(lastSeenId == null ? 0L : lastSeenId));
        return m;
    }

    @Transactional
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private static String cut(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max - 1) + "…";
    }
}
