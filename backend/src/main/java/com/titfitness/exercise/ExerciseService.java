package com.titfitness.exercise;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.common.security.CurrentUser;
import com.titfitness.exercise.dto.ExerciseRequest;
import com.titfitness.exercise.dto.ExerciseResponse;
import com.titfitness.user.UserService;
import com.titfitness.user.dto.PublicUserResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ExerciseService {

     private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "createdAt");

     private final ExerciseRepository exerciseRepository;
     private final UserService userService;

     public List<ExerciseResponse> findAll() {
          return toResponses(exerciseRepository.findAll(NEWEST_FIRST));
     }

     public ExerciseResponse findById(String id) {
          return toResponse(getExercise(id));
     }

     public ExerciseResponse create(ExerciseRequest request, CurrentUser currentUser) {
          Exercise exercise = new Exercise();
          exercise.setUserId(currentUser.id());
          apply(request, exercise);
          return toResponse(exerciseRepository.save(exercise));
     }

     public ExerciseResponse update(String id, ExerciseRequest request, CurrentUser currentUser) {
          Exercise exercise = getExercise(id);
          currentUser.requireOwnerOrAdmin(exercise.getUserId());
          apply(request, exercise);
          return toResponse(exerciseRepository.save(exercise));
     }

     public void delete(String id, CurrentUser currentUser) {
          Exercise exercise = getExercise(id);
          currentUser.requireOwnerOrAdmin(exercise.getUserId());
          exerciseRepository.delete(exercise);
     }

     private Exercise getExercise(String id) {
          return exerciseRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Exercise " + id + " not found"));
     }

     private ExerciseResponse toResponse(Exercise exercise) {
          return toResponses(List.of(exercise)).getFirst();
     }

     private List<ExerciseResponse> toResponses(List<Exercise> exercises) {
          Map<String, PublicUserResponse> authors = userService.publicProfiles(
                    exercises.stream().map(Exercise::getUserId).toList());
          return exercises.stream()
                    .map(exercise -> ExerciseResponse.from(exercise, authors.get(exercise.getUserId())))
                    .toList();
     }

     private static void apply(ExerciseRequest request, Exercise exercise) {
          exercise.setNameExer(request.nameExer());
          exercise.setTypeExer(request.typeExer());
          exercise.setImageExer(request.imageExer());
          exercise.setSupport(request.support());
          exercise.setRation(request.ration());
          exercise.setCalo(request.calo());
          exercise.setTime(request.time());
          exercise.setDifficulty(request.difficulty());
          exercise.setTargetAudience(request.targetAudience());
          exercise.setDescExer(request.descExer());
          exercise.setProcessing(request.processing() == null
                    ? List.of()
                    : request.processing().stream()
                              .map(step -> new Exercise.Processing(step.imageProcess(), step.descProcess()))
                              .toList());
     }
}
