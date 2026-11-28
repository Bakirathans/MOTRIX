package com.bolbahi.repository;

import java.util.List;

import com.bolbahi.entity.RepairJob;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobRepository extends JpaRepository<RepairJob, Long> {

    List<RepairJob> findAllByOrderByCreatedAtDescIdDesc();

    List<RepairJob> findByCustomerNameContainingIgnoreCaseOrderByCreatedAtDescIdDesc(String customerName);
}
