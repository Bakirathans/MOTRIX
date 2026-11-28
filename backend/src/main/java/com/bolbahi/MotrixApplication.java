package com.bolbahi;

import java.nio.file.Files;
import java.nio.file.Path;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class MotrixApplication {

    public static void main(String[] args) {
        resolveDefaultDatabasePath();
        SpringApplication.run(MotrixApplication.class, args);
    }

    /**
     * Resolves data/motrix.db consistently whether the application is started
     * from the repository root or from the backend/ directory.
     */
    private static void resolveDefaultDatabasePath() {
        if (System.getProperty("bolbahi.db.path") != null || System.getenv("BOLBAHI_DB_PATH") != null) {
            return;
        }
        Path rootDataDir = Path.of("data");
        Path parentDataDir = Path.of("..", "data");
        if (Files.isDirectory(rootDataDir)) {
            System.setProperty("bolbahi.db.path", rootDataDir.resolve("motrix.db").toString());
        } else if (Files.isDirectory(parentDataDir)) {
            System.setProperty("bolbahi.db.path", parentDataDir.resolve("motrix.db").normalize().toString());
        }
    }
}
