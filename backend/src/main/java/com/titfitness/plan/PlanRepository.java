package com.titfitness.plan;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;


@Repository
public interface PlanRepository extends MongoRepository<Plan, String> {
     
     Plan findByUserId(String userId);
     
     Plan findPlanById(String planId);

}
