package com.ezzitouna.backend.contact;

import jakarta.annotation.PreDestroy;
import jakarta.mail.internet.MimeMessage;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.BiConsumer;

/**
 * Envoi d'emails (réponses aux clients, suivi de commande, mot de passe oublié).
 * Tout part en arrière-plan : personne n'attend le serveur SMTP.
 */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final ObjectProvider<JavaMailSender> senderProvider;
    private final ContactMessageRepository repository;
    private final ExecutorService executor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "mail-sender");
        t.setDaemon(true);
        return t;
    });

    @Value("${spring.mail.username:}")
    private String from;

    @Value("${app.mail.from-name:Ezzitouna Commercial}")
    private String fromName;

    /** Adresse qui reçoit les réponses des clients (ex. la boîte Outlook de l'entreprise). */
    @Value("${app.mail.reply-to:}")
    private String replyTo;

    public MailService(ObjectProvider<JavaMailSender> senderProvider, ContactMessageRepository repository) {
        this.senderProvider = senderProvider;
        this.repository = repository;
    }

    /** true si un compte email est configuré (MAIL_USERNAME / MAIL_PASSWORD). */
    public boolean isConfigured() {
        return from != null && !from.isBlank() && senderProvider.getIfAvailable() != null;
    }

    public String fromAddress() {
        return isConfigured() ? from : null;
    }


    // =========================================================
    // ENVOI GÉNÉRIQUE
    // =========================================================

    /**
     * Envoie un email HTML en arrière-plan.
     * onDone(ok, erreurLisible) est appelé à la fin (peut être null).
     */
    public void sendAsync(String to, String subject, String plain, String html, BiConsumer<Boolean, String> onDone) {

        if (!isConfigured() || to == null || to.isBlank()) {
            if (onDone != null) onDone.accept(false, "Email non configuré sur le serveur.");
            return;
        }

        executor.submit(() -> {
            boolean ok;
            String error = null;
            try {
                JavaMailSender sender = senderProvider.getObject();
                MimeMessage mime = sender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(mime, true, "UTF-8");
                helper.setFrom(from, fromName);
                if (replyTo != null && !replyTo.isBlank()) helper.setReplyTo(replyTo.trim());
                helper.setTo(to);
                helper.setSubject(subject);
                helper.setText(plain, html);
                sender.send(mime);
                ok = true;
            } catch (Exception e) {
                ok = false;
                error = humanError(e);
                log.warn("Email à {} impossible : {}", to, e.getMessage());
            }
            if (onDone != null) {
                try {
                    onDone.accept(ok, error);
                } catch (Exception e) {
                    log.warn("Mise à jour après email impossible : {}", e.getMessage());
                }
            }
        });
    }

    /** Mise en page commune (couleurs Ezzitouna). bodyHtml doit déjà être échappé. */
    public static String layout(String bodyHtml) {
        return """
            <div style="background:#F1EEE2;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#23281C">
              <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden">
                <div style="background:#1E2A17;padding:18px 24px;border-bottom:3px solid #B08A26">
                  <span style="font-family:Georgia,serif;font-size:20px;color:#E2C46A">Ezzitouna Commercial</span>
                </div>
                <div style="padding:24px;font-size:15px;line-height:1.6">%s</div>
                <div style="padding:14px 24px;background:#FBFAF6;color:#6D7262;font-size:12px">
                  Paiement à la livraison · Livraison dans les 24 gouvernorats
                </div>
              </div>
            </div>
            """.formatted(bodyHtml);
    }

    public static String esc(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("\n", "<br>");
    }

    /** Bouton HTML (lien déjà sûr, construit par le serveur). */
    public static String button(String href, String label) {
        return "<p style=\"margin:22px 0\"><a href=\"" + esc(href) + "\" style=\"background:#4F6332;color:#ffffff;"
                + "padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold\">" + esc(label) + "</a></p>";
    }


    // =========================================================
    // RÉPONSE À UN MESSAGE DE CONTACT
    // =========================================================

    public void sendReplyAsync(Long messageId, String to, String clientName, String subject,
                               String original, String reply, String adminName) {

        String sign = adminName == null ? "L'équipe Ezzitouna" : adminName + " — Ezzitouna Commercial";
        String greet = hasGreeting(reply) ? "" : "Bonjour " + clientName + ",\n\n";

        String plain = greet + reply + "\n\n" + sign + "\n\n----- Votre message -----\n" + original;
        String html = layout(
                (hasGreeting(reply) ? "" : "<p style=\"margin:0 0 14px\">Bonjour " + esc(clientName) + ",</p>")
                        + "<p style=\"margin:0 0 20px\">" + esc(reply) + "</p>"
                        + "<p style=\"margin:0;color:#6D7262\">" + esc(sign) + "</p>"
                        + "<div style=\"margin-top:24px;padding:14px 16px;background:#F1EEE2;border-radius:10px;font-size:13px;color:#6D7262\">"
                        + "<strong style=\"color:#23281C\">Votre message :</strong><br>" + esc(original) + "</div>");

        sendAsync(to,
                "Re: " + (subject == null || subject.isBlank() ? "Votre message à Ezzitouna" : subject),
                plain, html,
                (ok, error) -> repository.findById(messageId).ifPresent(m -> {
                    m.setMailStatus(ok ? "ENVOYE" : "ECHEC");
                    m.setMailError(ok ? null : error);
                    repository.save(m);
                }));
    }

    /** L'admin a déjà écrit "Bonjour ..." ? On n'ajoute pas une deuxième salutation. */
    static boolean hasGreeting(String reply) {
        String r = reply.trim().toLowerCase();
        return r.startsWith("bonjour") || r.startsWith("bonsoir") || r.startsWith("salut")
                || r.startsWith("aslema") || r.startsWith("salam");
    }

    static String humanError(Exception e) {
        String msg = String.valueOf(e.getMessage());
        String lower = msg.toLowerCase();
        String text;
        if (lower.contains("authentication") || lower.contains("535") || lower.contains("username and password")) {
            text = "Identifiants email refusés : vérifiez MAIL_USERNAME et le mot de passe d'application.";
        } else if (lower.contains("timeout") || lower.contains("timed out") || lower.contains("connect")) {
            text = "Serveur email injoignable (connexion internet ou port 587 bloqué).";
        } else if (lower.contains("address") || lower.contains("recipient")) {
            text = "Adresse email du client refusée.";
        } else {
            text = msg;
        }
        return text.length() > 300 ? text.substring(0, 300) : text;
    }

    @PreDestroy
    void shutdown() {
        executor.shutdown();
    }
}
