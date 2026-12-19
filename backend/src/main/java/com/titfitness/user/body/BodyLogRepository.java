package com.titfitness.user.body;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface BodyLogRepository extends MongoRepository<BodyLog, String> {

     Optional<BodyLog> findByUserIdAndDate(String userId, LocalDate date);

     List<BodyLog> findByUserIdAndDateBetween(String userId, LocalDate from, LocalDate to, Sort sort);

     Optional<BodyLog> findFirstByUserIdOrderByDateDesc(String userId);
}
