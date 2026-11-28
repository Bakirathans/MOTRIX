package com.bolbahi.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.bolbahi.entity.JobStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CreateJobRequest {

    @NotBlank(message = "Customer name is required")
    @Size(max = 120, message = "Customer name must not exceed 120 characters")
    private String customerName;

    @Size(max = 160, message = "Vehicle details must not exceed 160 characters")
    private String vehicleDetails;

    @NotBlank(message = "Repair description is required")
    @Size(max = 500, message = "Repair description must not exceed 500 characters")
    private String repairDescription;

    @DecimalMin(value = "0.00", message = "Total amount must not be negative")
    private BigDecimal totalAmount;

    @DecimalMin(value = "0.00", message = "Advance amount must not be negative")
    private BigDecimal advanceAmount;

    private LocalDate pickupDate;

    private JobStatus status;

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getVehicleDetails() {
        return vehicleDetails;
    }

    public void setVehicleDetails(String vehicleDetails) {
        this.vehicleDetails = vehicleDetails;
    }

    public String getRepairDescription() {
        return repairDescription;
    }

    public void setRepairDescription(String repairDescription) {
        this.repairDescription = repairDescription;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public BigDecimal getAdvanceAmount() {
        return advanceAmount;
    }

    public void setAdvanceAmount(BigDecimal advanceAmount) {
        this.advanceAmount = advanceAmount;
    }

    public LocalDate getPickupDate() {
        return pickupDate;
    }

    public void setPickupDate(LocalDate pickupDate) {
        this.pickupDate = pickupDate;
    }

    public JobStatus getStatus() {
        return status;
    }

    public void setStatus(JobStatus status) {
        this.status = status;
    }
}
