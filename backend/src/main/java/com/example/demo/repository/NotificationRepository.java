package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.model.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findTop20ByRecipientEmailOrderByCreatedAtDesc(String email);

    List<Notification> findByRecipientEmailAndReadFalse(String email);

    long countByRecipientEmailAndReadFalse(String email);
}