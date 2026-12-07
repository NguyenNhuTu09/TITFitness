package com.titfitness.exercise;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.titfitness.common.exception.ResourceNotFoundException;
import java.util.Optional;
import java.util.List;
import java.util.ArrayList;
import com.titfitness.exercise.dto.ExerciseDTO;

@Service
@Transactional
public class ExerciseService {
     
     @Autowired
     private ExerciseRepository exerciseRepository;

     public ExerciseService(){
     }

     public ExerciseService(ExerciseRepository thExerciseRepository){
          exerciseRepository = thExerciseRepository;
     }

     public static Exercise getExerDTOFromExer(ExerciseDTO exerciseDTO){
          Exercise exercise = new Exercise(exerciseDTO);
          return exercise;
     }

     public static ExerciseDTO getExerFromExerDTO(Exercise exercise){
          ExerciseDTO exerciseDTO = new ExerciseDTO(exercise);
          return exerciseDTO;
     }

     public List<ExerciseDTO> listExercises(){
          List<Exercise> exercises = exerciseRepository.findAll();
          List<ExerciseDTO> exerciseDTOs = new ArrayList<>();

          for(Exercise exercise: exercises){
               ExerciseDTO exerciseDTO = getExerFromExerDTO(exercise);
               exerciseDTOs.add(exerciseDTO);
          }
          return exerciseDTOs;
     }

     public Exercise addExer(ExerciseDTO exerciseDTO){
          Exercise exercise = getExerDTOFromExer(exerciseDTO);
          exerciseRepository.save(exercise);
          return exercise;
     }

     public Exercise getSingleExer(String theId) throws DataAccessException{
          Optional<Exercise> optionalExercise = exerciseRepository.findById(theId);
          if(!optionalExercise.isPresent()){
               throw new ResourceNotFoundException("Bài tập không tồn tại");
          }
          return optionalExercise.get();
     }

     public void deleteExer(String theId) throws DataAccessException{
          Optional<Exercise> optionalExercise = exerciseRepository.findById(theId);
          if(!optionalExercise.isPresent()){
               throw new ResourceNotFoundException("Bài tập không tồn tại");
          }
          exerciseRepository.deleteById(theId);
     }
}
