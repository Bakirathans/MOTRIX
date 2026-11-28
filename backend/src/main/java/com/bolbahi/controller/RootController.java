package com.bolbahi.controller;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class RootController {

    @GetMapping("/")
    public ResponseEntity<Map<String, String>> root() {
        Map<String, String> body = new LinkedHashMap<>();
        body.put("application", "MOTRIX");
        body.put("status", "UP");
        body.put("healthEndpoint", "/api/health");
        return ResponseEntity.ok(body);
    }
}
