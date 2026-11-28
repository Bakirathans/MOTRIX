package com.bolbahi.controller;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class HealthController {

    private static final Logger log = LoggerFactory.getLogger(HealthController.class);

    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        try {
            Integer result = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            if (result != null && result == 1) {
                Map<String, String> body = new LinkedHashMap<>();
                body.put("status", "UP");
                body.put("application", "MOTRIX");
                return ResponseEntity.ok(body);
            }
            return databaseDownResponse("Unexpected database health check result");
        } catch (DataAccessException ex) {
            log.error("SQLite health check failed", ex);
            return databaseDownResponse("Database connectivity check failed");
        } catch (Exception ex) {
            log.error("Unexpected error during health check", ex);
            return databaseDownResponse("Health check encountered an internal error");
        }
    }

    private ResponseEntity<Map<String, String>> databaseDownResponse(String message) {
        Map<String, String> body = new LinkedHashMap<>();
        body.put("status", "DOWN");
        body.put("application", "MOTRIX");
        body.put("error", message);
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
    }
}
