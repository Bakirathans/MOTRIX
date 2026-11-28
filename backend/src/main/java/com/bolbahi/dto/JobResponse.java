package com.bolbahi.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.bolbahi.entity.JobStatus;
import com.bolbahi.entity.RepairJob;

public class JobResponse {

    private Long id;
    private String customerName;
    private String vehicleDetails;
    private String repairDescription;
    private BigDecimal totalAmount;
    private BigDecimal advanceAmount;
    private BigDecimal balanceAmount;
    private LocalDate pickupDate;
    private JobStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static JobResponse from(RepairJob job) {
        JobResponse dto = new JobResponse();
        dto.id = job.getId();
        dto.customerName = job.getCustomerName();
        dto.vehicleDetails = job.getVehicleDetails();
        dto.repairDescription = job.getRepairDescription();
        dto.totalAmount = job.getTotalAmount();
        dto.advanceAmount = job.getAdvanceAmount();
        if (job.getTotalAmount() != null) {
            BigDecimal advance = job.getAdvanceAmount() != null ? job.getAdvanceAmount() : BigDecimal.ZERO;
            dto.balanceAmount = job.getTotalAmount().subtract(advance);
        }
        dto.pickupDate = job.getPickupDate();
        dto.status = job.getStatus();
        dto.createdAt = job.getCreatedAt();
        dto.updatedAt = job.getUpdatedAt();
        return dto;
    }

    public Long getId() {
        return id;
    }

    public String getCustomerName() {
        return customerName;
    }

    public String getVehicleDetails() {
        return vehicleDetails;
    }

    public String getRepairDescription() {
        return repairDescription;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public BigDecimal getAdvanceAmount() {
        return advanceAmount;
    }

    public BigDecimal getBalanceAmount() {
        return balanceAmount;
    }

    public LocalDate getPickupDate() {
        return pickupDate;
    }

    public JobStatus getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
