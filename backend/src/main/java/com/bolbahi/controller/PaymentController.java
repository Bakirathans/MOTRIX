package com.bolbahi.controller;

import com.bolbahi.dto.PaymentSummaryResponse;
import com.bolbahi.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/pending")
    public ResponseEntity<PaymentSummaryResponse> getPendingPayments() {
        return ResponseEntity.ok(paymentService.getPendingPayments());
    }
}
