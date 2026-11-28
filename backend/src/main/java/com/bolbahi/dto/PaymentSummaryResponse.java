package com.bolbahi.dto;

import java.math.BigDecimal;
import java.util.List;

public class PaymentSummaryResponse {

    private BigDecimal totalPendingAmount;
    private BigDecimal totalAdvanceAmount;
    private int pendingJobsCount;
    private List<JobResponse> pendingJobs;

    public PaymentSummaryResponse(
            BigDecimal totalPendingAmount,
            BigDecimal totalAdvanceAmount,
            int pendingJobsCount,
            List<JobResponse> pendingJobs) {
        this.totalPendingAmount = totalPendingAmount;
        this.totalAdvanceAmount = totalAdvanceAmount;
        this.pendingJobsCount = pendingJobsCount;
        this.pendingJobs = pendingJobs;
    }

    public BigDecimal getTotalPendingAmount() {
        return totalPendingAmount;
    }

    public BigDecimal getTotalAdvanceAmount() {
        return totalAdvanceAmount;
    }

    public int getPendingJobsCount() {
        return pendingJobsCount;
    }

    public List<JobResponse> getPendingJobs() {
        return pendingJobs;
    }
}
