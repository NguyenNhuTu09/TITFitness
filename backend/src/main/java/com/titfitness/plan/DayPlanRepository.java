package com.titfitness.plan;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;


@Repository
public interface DayPlanRepository extends MongoRepository<DayPlan, String> {

     DayPlan findDayPlanById(String theId);

}
