package com.ezzitouna.backend.customer;

import com.ezzitouna.backend.auth.LoginAttemptService;
import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.repository.OrderRepository;
import com.ezzitouna.backend.security.JwtService;
import com.ezzitouna.backend.service.OrderService;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.regex.Pattern;

@Service
public class CustomerService {

    public static final String ROLE = "CLIENT";

    private static final Pattern EMAIL = Pattern.compile("^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+$");
    private static final Pattern PHONE = Pattern.compile("^(\\+216|00216)?[2-9]\\d{7}$");

    private final CustomerRepository repository;
    private final OrderRepository orders;
    private final OrderService orderService;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final LoginAttemptService attempts;

    public CustomerService(CustomerRepository repository, OrderRepository orders, OrderService orderService,
                           PasswordEncoder encoder, JwtService jwt, LoginAttemptService attempts) {
        this.repository = repository;
        this.orders = orders;
        this.orderService = orderService;
        this.encoder = encoder;
        this.jwt = jwt;
        this.attempts = attempts;
    }


    // ---------------- inscription / connexion ----------------

    @Transactional
    public Map<String, Object> register(Map<String, String> body) {

        String prenom = required(body.get("prenom"), "Indiquez votre prénom.");
        String nom = required(body.get("nom"), "Indiquez votre nom.");
        String email = required(body.get("email"), "Indiquez votre email.").toLowerCase();
        String phone = phone(body.get("telephone"));
        String password = body.get("password");

        if (!EMAIL.matcher(email).matches()) throw new RuntimeException("Adresse email invalide.");
        checkPassword(password);
        if (repository.existsByEmailIgnoreCase(email)) {
            throw new RuntimeException("Un compte existe déjà avec cet email. Connectez-vous.");
        }

        Customer c = new Customer();
        c.setPrenom(cut(prenom, 80));
        c.setNom(cut(nom, 80));
        c.setEmail(email);
        c.setTelephone(phone);
        c.setPassword(encoder.encode(password));
        c.setActive(true);
        repository.save(c);

        return session(c);
    }

    public Map<String, Object> login(String email, String password, String ip) {

        String key = "client:" + (email == null ? "" : email.trim().toLowerCase());
        attempts.checkAllowed(key, ip);

        Customer c = repository.findByEmailIgnoreCase(email == null ? "" : email.trim()).orElse(null);
        if (c == null || password == null || !encoder.matches(password, c.getPassword())) {
            attempts.failed(key, ip);
            throw new RuntimeException("Email ou mot de passe incorrect.");
        }
        if (!Boolean.TRUE.equals(c.getActive())) {
            throw new RuntimeException("Ce compte est désactivé. Contactez-nous.");
        }
        attempts.succeeded(key, ip);
        return session(c);
    }

    private Map<String, Object> session(Customer c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("token", jwt.generateToken(c.getEmail(), ROLE));
        m.put("customer", view(c));
        return m;
    }


    // ---------------- profil ----------------

    /** Client connecté (jeton CLIENT), ou null. */
    public Customer current() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null || a.getAuthorities().stream().noneMatch(g -> ("ROLE_" + ROLE).equals(g.getAuthority()))) {
            return null;
        }
        return repository.findByEmailIgnoreCase(String.valueOf(a.getName()))
                .filter(c -> Boolean.TRUE.equals(c.getActive()))
                .orElse(null);
    }

    private Customer me() {
        Customer c = current();
        if (c == null) throw new RuntimeException("Session expirée : reconnectez-vous.");
        return c;
    }

    public Map<String, Object> profile() {
        return view(me());
    }

    @Transactional
    public Map<String, Object> update(Map<String, String> body) {
        Customer c = me();
        if (body.get("prenom") != null) c.setPrenom(cut(required(body.get("prenom"), "Indiquez votre prénom."), 80));
        if (body.get("nom") != null) c.setNom(cut(required(body.get("nom"), "Indiquez votre nom."), 80));
        if (body.get("telephone") != null) c.setTelephone(phone(body.get("telephone")));
        if (body.containsKey("adresseLivraison")) c.setAdresseLivraison(blank(cut(body.get("adresseLivraison"), 500)));
        if (body.containsKey("ville")) c.setVille(blank(cut(body.get("ville"), 100)));
        return view(repository.save(c));
    }

    @Transactional
    public void changePassword(String current, String next) {
        Customer c = me();
        if (current == null || !encoder.matches(current, c.getPassword())) {
            throw new RuntimeException("Mot de passe actuel incorrect.");
        }
        checkPassword(next);
        c.setPassword(encoder.encode(next));
        repository.save(c);
    }


    // ---------------- commandes ----------------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> myOrders() {
        Customer c = me();
        List<Map<String, Object>> list = new ArrayList<>();
        for (Order o : orders.findByCustomerIdOrderByDateCommandeDesc(c.getId())) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", o.getId());
            m.put("reference", o.getReference());
            m.put("status", o.getStatus());
            m.put("dateCommande", o.getDateCommande());
            m.put("completedDate", o.getCompletedDate());
            m.put("cancellationReason", o.getCancellationReason());
            m.put("prenom", o.getPrenom());
            m.put("nom", o.getNom());
            m.put("telephone", o.getTelephone());
            m.put("email", o.getEmail());
            m.put("adresseLivraison", o.getAdresseLivraison());
            m.put("ville", o.getVille());
            m.put("subtotal", o.getSubtotal());
            m.put("discount", o.getDiscount());
            m.put("couponCode", o.getCouponCode());
            m.put("shippingFee", o.getShippingFee());
            m.put("total", o.getTotal());
            List<Map<String, Object>> items = new ArrayList<>();
            for (OrderItem i : o.getItems()) {
                Map<String, Object> it = new LinkedHashMap<>();
                it.put("productId", i.getProduct() != null ? i.getProduct().getId() : null);
                it.put("productName", i.getProductName());
                it.put("image", i.getProduct() != null ? i.getProduct().getImage() : null);
                it.put("quantity", i.getQuantity());
                it.put("unitPrice", i.getUnitPrice());
                it.put("lineTotal", i.getLineTotal());
                items.add(it);
            }
            m.put("items", items);
            list.add(m);
        }
        return list;
    }

    @Transactional
    public Object cancel(String reference, String reason) {
        Customer c = me();
        Order o = orders.findByReferenceIgnoreCase(reference == null ? "" : reference.trim())
                .filter(x -> x.getCustomer() != null && x.getCustomer().getId().equals(c.getId()))
                .orElseThrow(() -> new RuntimeException("Commande introuvable."));
        return orderService.cancelByClient(o.getReference(), o.getTelephone(), reason);
    }


    // ---------------- outils ----------------

    static Map<String, Object> view(Customer c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("prenom", c.getPrenom());
        m.put("nom", c.getNom());
        m.put("email", c.getEmail());
        m.put("telephone", c.getTelephone());
        m.put("adresseLivraison", c.getAdresseLivraison());
        m.put("ville", c.getVille());
        m.put("createdAt", c.getCreatedAt());
        return m;
    }

    static void checkPassword(String p) {
        if (p == null || p.length() < 8 || !p.matches(".*[A-Za-z].*") || !p.matches(".*\\d.*")) {
            throw new RuntimeException("Le mot de passe doit faire au moins 8 caractères, avec des lettres et des chiffres.");
        }
    }

    static String phone(String raw) {
        String p = raw == null ? "" : raw.replaceAll("[\\s.\\-()]", "");
        if (!PHONE.matcher(p).matches()) throw new RuntimeException("Numéro de téléphone invalide (8 chiffres).");
        return p;
    }

    private static String required(String v, String msg) {
        if (v == null || v.trim().isEmpty()) throw new RuntimeException(msg);
        return v.trim();
    }

    private static String cut(String v, int max) {
        if (v == null) return null;
        String t = v.trim();
        return t.length() > max ? t.substring(0, max) : t;
    }

    private static String blank(String v) {
        return v == null || v.isEmpty() ? null : v;
    }
}
