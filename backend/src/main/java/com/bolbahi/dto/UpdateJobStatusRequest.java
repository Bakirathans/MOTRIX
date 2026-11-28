package com.bolbahi.dto;

import com.bolbahi.entity.JobStatus;
import jakarta.validation.constraints.NotNull;

public class UpdateJobStatusRequest {

    @NotNull(message = "Status is required")
    private JobStatus status;

    public JobStatus getStatus() {
        return status;
    }

    public void setStatus(JobStatus status) {
        this.status = status;
    }
}
