package com.titfitness.food;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface FoodRepository extends MongoRepository<Food, String> {

     /** Spring Data escapes the value, so user input cannot inject a regular expression. */
     List<Food> findByNameFoodContainingIgnoreCase(String nameFood, Sort sort);
}
