package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.example.demo.model.WaitlistEntry;

public interface WaitlistRepository extends JpaRepository<WaitlistEntry, Long> {

    List<WaitlistEntry> findByRoomIdOrderByJoinedAtAsc(Long roomId);

    Optional<WaitlistEntry> findFirstByRoomIdOrderByJoinedAtAsc(Long roomId);

    List<WaitlistEntry> findByUserEmail(String email);

    boolean existsByRoomIdAndUserEmail(Long roomId, String email);

    void deleteByRoomIdAndUserEmail(Long roomId, String email);

    @Query("SELECT DISTINCT w.room.id FROM WaitlistEntry w")
    List<Long> findDistinctRoomIds();

    List<WaitlistEntry> findAllByOrderByRoomIdAscJoinedAtAsc();
}