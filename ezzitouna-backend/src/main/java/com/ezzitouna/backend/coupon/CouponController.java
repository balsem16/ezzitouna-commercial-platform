package com.ezzitouna.backend.coupon;

import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Codes promo (admin). L'application d'un code se fait via /orders/quote. */
@RestController
@RequestMapping("/coupons")
public class CouponController {

    private final CouponService service;

    public CouponController(CouponService service) {
        this.service = service;
    }

    @GetMapping
    public List<Coupon> all() {
        return service.all();
    }

    @PostMapping
    public Coupon create(@RequestBody Coupon coupon) {
        return service.save(null, coupon);
    }

    @PutMapping("/{id}")
    public Coupon update(@PathVariable Long id, @RequestBody Coupon coupon) {
        return service.save(id, coupon);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
