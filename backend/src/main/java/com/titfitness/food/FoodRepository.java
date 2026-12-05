package com.titfitness.food;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.titfitness.food.dto.FoodDTO;


@Repository
public interface FoodRepository extends MongoRepository<Food, String> {

     void save(FoodDTO foodDTO);

     Food findFoodById(String id);

     List<Food> findByNameFoodContainingIgnoreCase(String nameFood);

}



