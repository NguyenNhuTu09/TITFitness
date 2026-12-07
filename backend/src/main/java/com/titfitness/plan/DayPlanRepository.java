package com.titfitness.plan;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface DayPlanRepository extends MongoRepository<DayPlan, String> {

     List<DayPlan> findByPlanIdOrderByDateAsc(String planId);

     /** One indexed delete instead of loading every day plan of every user (the old implementation). */
     void deleteByPlanId(String planId);
}
