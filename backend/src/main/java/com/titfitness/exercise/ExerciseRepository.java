package com.titfitness.exercise;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.titfitness.exercise.dto.ExerciseDTO;

@Repository
public interface ExerciseRepository extends MongoRepository<Exercise, String> {
     void save(ExerciseDTO exerciseDTO);

}
