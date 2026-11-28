package com.bolbahi;

import com.bolbahi.repository.JobRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "spring.datasource.url=jdbc:sqlite:target/test-bolbahi-phase03.db")
class JobAndPaymentIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JobRepository jobRepository;

    @BeforeEach
    void cleanTestDb() {
        jobRepository.deleteAll();
    }

    @Test
    void createAndRetrieveJobsSortedNewestFirst() throws Exception {
        mockMvc.perform(post("/api/jobs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerName": "Kumar",
                                  "vehicleDetails": "Honda Activa",
                                  "repairDescription": "Engine service",
                                  "totalAmount": 1500,
                                  "advanceAmount": 500,
                                  "pickupDate": "2026-11-28"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.customerName").value("Kumar"))
                .andExpect(jsonPath("$.balanceAmount").value(1000.0))
                .andExpect(jsonPath("$.status").value("PENDING"));

        mockMvc.perform(post("/api/jobs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerName": "Suresh",
                                  "repairDescription": "Brake pad change"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.advanceAmount").value(0.0))
                .andExpect(jsonPath("$.balanceAmount").doesNotExist());

        mockMvc.perform(get("/api/jobs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].customerName").value("Suresh"))
                .andExpect(jsonPath("$[1].customerName").value("Kumar"));
    }

    @Test
    void searchCustomerCaseInsensitiveAndGetSingleJob() throws Exception {
        String response = mockMvc.perform(post("/api/jobs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerName": "Kumaravel",
                                  "repairDescription": "Chain sprocket"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Long id = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(response).get("id").asLong();

        mockMvc.perform(get("/api/jobs/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerName").value("Kumaravel"));

        mockMvc.perform(get("/api/jobs").param("customerName", "kumar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].customerName").value("Kumaravel"));

        mockMvc.perform(get("/api/jobs/999999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateJobAndStatusAndPaymentSummary() throws Exception {
        String createdJson = mockMvc.perform(post("/api/jobs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerName": "Imran",
                                  "repairDescription": "Clutch plate",
                                  "totalAmount": 2000,
                                  "advanceAmount": 500
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Long id = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(createdJson).get("id").asLong();

        // Job with unknown totalAmount should be excluded from pending payment summary
        mockMvc.perform(post("/api/jobs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerName": "Karthik",
                                  "repairDescription": "Inspection",
                                  "advanceAmount": 200
                                }
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(put("/api/jobs/" + id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "totalAmount": 2200,
                                  "advanceAmount": 700
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balanceAmount").value(1500.0));

        mockMvc.perform(patch("/api/jobs/" + id + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "status": "IN_PROGRESS" }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        mockMvc.perform(get("/api/payments/pending"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pendingJobsCount").value(1))
                .andExpect(jsonPath("$.totalPendingAmount").value(1500.0))
                .andExpect(jsonPath("$.totalAdvanceAmount").value(700.0));
    }

    @Test
    void rejectsInvalidInputsAndExcessAdvance() throws Exception {
        mockMvc.perform(post("/api/jobs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerName": "",
                                  "repairDescription": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.customerName").exists())
                .andExpect(jsonPath("$.details.repairDescription").exists());

        mockMvc.perform(post("/api/jobs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerName": "Ravi",
                                  "repairDescription": "Oil change",
                                  "totalAmount": 500,
                                  "advanceAmount": 800
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/jobs/1/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "status": "INVALID_STATUS" }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void handlesMalformedJsonNegativeAmountsMissingUpdateIdsAndEmptySearch() throws Exception {
        // Malformed JSON
        mockMvc.perform(post("/api/jobs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ invalid json"))
                .andExpect(status().isBadRequest());

        // Negative amounts
        mockMvc.perform(post("/api/jobs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerName": "Ravi",
                                  "repairDescription": "Brake check",
                                  "totalAmount": -100,
                                  "advanceAmount": -50
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Unknown job ID on PUT and PATCH
        mockMvc.perform(put("/api/jobs/999999")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "repairDescription": "Updated" }
                                """))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/jobs/999999/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "status": "COMPLETED" }
                                """))
                .andExpect(status().isNotFound());

        // Empty customer search returns all; non-matching returns empty array
        mockMvc.perform(get("/api/jobs").param("customerName", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/jobs").param("customerName", "NoSuchCustomer"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }
}
