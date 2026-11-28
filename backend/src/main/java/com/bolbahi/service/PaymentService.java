package com.bolbahi.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import com.bolbahi.dto.JobResponse;
import com.bolbahi.dto.PaymentSummaryResponse;
import com.bolbahi.entity.RepairJob;
import com.bolbahi.repository.JobRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentService {

    private final JobRepository jobRepository;

    public PaymentService(JobRepository jobRepository) {
        this.jobRepository = jobRepository;
    }

    @Transactional(readOnly = true)
    public PaymentSummaryResponse getPendingPayments() {
        List<RepairJob> allJobs = jobRepository.findAllByOrderByCreatedAtDescIdDesc();

        List<JobResponse> pendingJobs = allJobs.stream()
                .filter(job -> job.getTotalAmount() != null)
                .map(JobResponse::from)
                .filter(dto -> dto.getBalanceAmount() != null
                        && dto.getBalanceAmount().compareTo(BigDecimal.ZERO) > 0)
                .toList();

        BigDecimal totalPending = pendingJobs.stream()
                .map(JobResponse::getBalanceAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal totalAdvance = pendingJobs.stream()
                .map(dto -> dto.getAdvanceAmount() != null ? dto.getAdvanceAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        return new PaymentSummaryResponse(
                totalPending,
                totalAdvance,
                pendingJobs.size(),
                pendingJobs
        );
    }
}
