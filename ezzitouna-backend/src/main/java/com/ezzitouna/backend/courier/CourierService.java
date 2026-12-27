package com.ezzitouna.backend.courier;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.repository.OrderRepository;
import com.ezzitouna.backend.service.OrderService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class CourierService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String CHARS = "abcdefghijkmnpqrstuvwxyz23456789";

    private final CourierRepository repository;
    private final OrderRepository orderRepository;
    private final OrderService orderService;

    public CourierService(CourierRepository repository, OrderRepository orderRepository, OrderService orderService) {
        this.repository = repository;
        this.orderRepository = orderRepository;
        this.orderService = orderService;
    }

    static String newToken() {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 32; i++) sb.append(CHARS.charAt(RANDOM.nextInt(CHARS.length())));
        return sb.toString();
    }


    // ---------------- ADMIN ----------------

    public List<Map<String, Object>> all() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Courier c : repository.findAllByOrderByNameAsc()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("name", c.getName());
            m.put("phone", c.getPhone());
            m.put("zone", c.getZone());
            m.put("active", c.getActive());
            m.put("token", c.getToken());
            m.put("activeDeliveries", orderRepository.countByCourierIdAndStatusIn(
                    c.getId(), List.of(OrderService.EN_PREPARATION, OrderService.EXPEDIEE)));
            m.put("delivered", orderRepository.countByCourierIdAndStatusIn(c.getId(), List.of(OrderService.LIVREE)));
            list.add(m);
        }
        return list;
    }

    @Transactional
    public Courier save(Long id, Courier in) {
        Courier c = id == null ? new Courier()
                : repository.findById(id).orElseThrow(() -> new RuntimeException("Livreur introuvable."));
        String name = in.getName() == null ? "" : in.getName().trim();
        if (name.length() < 2) throw new RuntimeException("Indiquez le nom du livreur.");
        String phone = in.getPhone() == null ? null : in.getPhone().replaceAll("[\\s.\\-()]", "");
        if (phone != null && !phone.isEmpty() && !phone.matches("^(\\+216|00216)?\\d{8}$")) {
            throw new RuntimeException("Téléphone invalide (8 chiffres).");
        }
        c.setName(name);
        c.setPhone(phone == null || phone.isEmpty() ? null : phone);
        c.setZone(in.getZone() == null || in.getZone().isBlank() ? null : in.getZone().trim());
        c.setActive(in.getActive() == null || in.getActive());
        if (c.getToken() == null) c.setToken(newToken());
        return repository.save(c);
    }

    /** Nouveau lien : l'ancien ne marche plus (lien perdu, livreur parti…). */
    @Transactional
    public Courier regenerateToken(Long id) {
        Courier c = repository.findById(id).orElseThrow(() -> new RuntimeException("Livreur introuvable."));
        c.setToken(newToken());
        return repository.save(c);
    }

    @Transactional
    public void delete(Long id) {
        if (orderRepository.countByCourierIdAndStatusIn(id, List.of(OrderService.EN_PREPARATION, OrderService.EXPEDIEE)) > 0) {
            throw new RuntimeException("Ce livreur a des livraisons en cours : réaffectez-les ou désactivez-le.");
        }
        orderRepository.clearCourier(id);
        repository.deleteById(id);
    }

    @Transactional
    public Order assign(Long orderId, Long courierId) {
        Courier c = null;
        if (courierId != null) {
            c = repository.findById(courierId).orElseThrow(() -> new RuntimeException("Livreur introuvable."));
            if (!Boolean.TRUE.equals(c.getActive())) throw new RuntimeException("Ce livreur est désactivé.");
        }
        return orderService.assignCourier(orderId, c);
    }


    // ---------------- PAGE DU LIVREUR (lien secret) ----------------

    private Courier byToken(String token) {
        if (token == null || token.length() < 20) throw new RuntimeException("Lien invalide.");
        Courier c = repository.findByToken(token).orElseThrow(() -> new RuntimeException("Lien invalide ou expiré."));
        if (!Boolean.TRUE.equals(c.getActive())) throw new RuntimeException("Ce lien a été désactivé.");
        return c;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> deliveries(String token) {
        Courier c = byToken(token);
        List<Map<String, Object>> todo = new ArrayList<>();
        List<Map<String, Object>> done = new ArrayList<>();
        LocalDateTime since = LocalDateTime.now().minusDays(2);
        for (Order o : orderRepository.findByCourierIdOrderByDateCommandeDesc(c.getId())) {
            if (OrderService.EN_PREPARATION.equals(o.getStatus()) || OrderService.EXPEDIEE.equals(o.getStatus())) {
                todo.add(view(o));
            } else if (OrderService.LIVREE.equals(o.getStatus()) && o.getCompletedDate() != null && o.getCompletedDate().isAfter(since)) {
                done.add(view(o));
            }
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("courier", c.getName());
        res.put("zone", c.getZone());
        res.put("todo", todo);
        res.put("doneRecently", done);
        return res;
    }

    /** Ce que le livreur a besoin de voir (pas d'email, pas de notes internes). */
    private static Map<String, Object> view(Order o) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", o.getId());
        m.put("reference", o.getReference());
        m.put("status", o.getStatus());
        m.put("client", (o.getPrenom() == null ? "" : o.getPrenom()) + " " + (o.getNom() == null ? "" : o.getNom()));
        m.put("telephone", o.getTelephone());
        m.put("adresse", o.getAdresseLivraison());
        m.put("ville", o.getVille());
        m.put("notes", o.getNotes());
        m.put("total", o.getTotal());
        m.put("dateCommande", o.getDateCommande());
        m.put("completedDate", o.getCompletedDate());
        List<Map<String, Object>> items = new ArrayList<>();
        o.getItems().forEach(i -> items.add(Map.of(
                "name", i.getProductName() != null ? i.getProductName() : "Produit",
                "quantity", i.getQuantity())));
        m.put("items", items);
        return m;
    }

    @Transactional
    public Map<String, Object> markDelivered(String token, Long orderId) {
        Courier c = byToken(token);
        Order o = orderRepository.findById(orderId).orElseThrow(() -> new RuntimeException("Commande introuvable."));
        if (o.getCourier() == null || !o.getCourier().getId().equals(c.getId())) {
            throw new RuntimeException("Cette commande ne vous est pas affectée.");
        }
        orderService.markDeliveredByCourier(o, c.getName());
        return view(o);
    }

    @Transactional
    public Map<String, Object> reportProblem(String token, Long orderId, String problem) {
        Courier c = byToken(token);
        Order o = orderRepository.findById(orderId).orElseThrow(() -> new RuntimeException("Commande introuvable."));
        if (o.getCourier() == null || !o.getCourier().getId().equals(c.getId())) {
            throw new RuntimeException("Cette commande ne vous est pas affectée.");
        }
        String p = problem == null ? "" : problem.trim();
        if (p.length() < 3) throw new RuntimeException("Décrivez le problème.");
        orderService.courierProblem(o, c.getName(), p.length() > 300 ? p.substring(0, 300) : p);
        return view(o);
    }
}
