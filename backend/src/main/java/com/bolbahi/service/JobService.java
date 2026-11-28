package com.bolbahi.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import com.bolbahi.dto.CreateJobRequest;
import com.bolbahi.dto.JobResponse;
import com.bolbahi.dto.UpdateJobRequest;
import com.bolbahi.entity.JobStatus;
import com.bolbahi.entity.RepairJob;
import com.bolbahi.exception.BadRequestException;
import com.bolbahi.exception.ResourceNotFoundException;
import com.bolbahi.repository.JobRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class JobService {

    private final JobRepository jobRepository;

    public JobService(JobRepository jobRepository) {
        this.jobRepository = jobRepository;
    }

    @Transactional
    public JobResponse createJob(CreateJobRequest request) {
        RepairJob job = new RepairJob();
        job.setCustomerName(request.getCustomerName().trim());
        job.setVehicleDetails(trimToNull(request.getVehicleDetails()));
        job.setRepairDescription(request.getRepairDescription().trim());

        BigDecimal total = normalizeAmount(request.getTotalAmount());
        BigDecimal advance = request.getAdvanceAmount() != null
                ? normalizeAmount(request.getAdvanceAmount())
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        validateAmounts(total, advance);

        job.setTotalAmount(total);
        job.setAdvanceAmount(advance);
        job.setPickupDate(request.getPickupDate());
        job.setStatus(request.getStatus() != null ? request.getStatus() : JobStatus.PENDING);

        RepairJob saved = jobRepository.save(job);
        return JobResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<JobResponse> getJobs(String customerName) {
        List<RepairJob> jobs;
        if (customerName != null && !customerName.trim().isEmpty()) {
            jobs = jobRepository.findByCustomerNameContainingIgnoreCaseOrderByCreatedAtDescIdDesc(customerName.trim());
        } else {
            jobs = jobRepository.findAllByOrderByCreatedAtDescIdDesc();
        }
        return jobs.stream().map(JobResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public JobResponse getJobById(Long id) {
        return JobResponse.from(findJobOrThrow(id));
    }

    @Transactional
    public JobResponse updateJob(Long id, UpdateJobRequest request) {
        RepairJob job = findJobOrThrow(id);

        if (request.getCustomerName() != null) {
            String trimmed = request.getCustomerName().trim();
            if (trimmed.isEmpty()) {
                throw new BadRequestException("Customer name must not be blank");
            }
            job.setCustomerName(trimmed);
        }

        if (request.getVehicleDetails() != null) {
            job.setVehicleDetails(trimToNull(request.getVehicleDetails()));
        }

        if (request.getRepairDescription() != null) {
            String trimmed = request.getRepairDescription().trim();
            if (trimmed.isEmpty()) {
                throw new BadRequestException("Repair description must not be blank");
            }
            job.setRepairDescription(trimmed);
        }

        BigDecimal newTotal = request.getTotalAmount() != null
                ? normalizeAmount(request.getTotalAmount())
                : job.getTotalAmount();
        BigDecimal newAdvance = request.getAdvanceAmount() != null
                ? normalizeAmount(request.getAdvanceAmount())
                : job.getAdvanceAmount();

        validateAmounts(newTotal, newAdvance);

        job.setTotalAmount(newTotal);
        job.setAdvanceAmount(newAdvance);

        if (request.getPickupDate() != null) {
            job.setPickupDate(request.getPickupDate());
        }
        if (request.getStatus() != null) {
            job.setStatus(request.getStatus());
        }

        RepairJob updated = jobRepository.save(job);
        return JobResponse.from(updated);
    }

    @Transactional
    public JobResponse updateJobStatus(Long id, JobStatus status) {
        RepairJob job = findJobOrThrow(id);
        job.setStatus(status);
        RepairJob updated = jobRepository.save(job);
        return JobResponse.from(updated);
    }

    private RepairJob findJobOrThrow(Long id) {
        return jobRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Repair job not found with id: " + id));
    }

    private BigDecimal normalizeAmount(BigDecimal value) {
        if (value == null) {
            return null;
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private void validateAmounts(BigDecimal totalAmount, BigDecimal advanceAmount) {
        if (advanceAmount != null && advanceAmount.compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("Advance amount must not be negative");
        }
        if (totalAmount != null) {
            if (totalAmount.compareTo(BigDecimal.ZERO) < 0) {
                throw new BadRequestException("Total amount must not be negative");
            }
            if (advanceAmount != null && advanceAmount.compareTo(totalAmount) > 0) {
                throw new BadRequestException("Advance amount must not exceed total amount");
            }
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
