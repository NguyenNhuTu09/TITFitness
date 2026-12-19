package com.titfitness.exercise;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.common.security.CurrentUser;
import com.titfitness.common.web.CatalogFilters;
import com.titfitness.common.web.CatalogSearch;
import com.titfitness.common.web.CatalogSort;
import com.titfitness.common.web.PageResponse;
import com.titfitness.exercise.dto.ExerciseFilter;
import com.titfitness.exercise.dto.ExerciseRequest;
import com.titfitness.exercise.dto.ExerciseResponse;
import com.titfitness.user.UserService;
import com.titfitness.user.dto.PublicUserResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ExerciseService {

     private final ExerciseRepository exerciseRepository;
     private final UserService userService;
     private final MongoTemplate mongoTemplate;

     /** One page of exercises that match every given filter; {@code null} filters are ignored. */
     public PageResponse<ExerciseResponse> find(ExerciseFilter filter, String sort, Pageable pageable) {
          List<Criteria> criteria = new ArrayList<>();
          if (filter.type() != null) {
               criteria.add(Criteria.where("typeExer").is(filter.type()));
          }
          if (filter.difficulty() != null) {
               criteria.add(Criteria.where("difficulty").is(filter.difficulty()));
          }
          if (filter.maxTime() != null) {
               criteria.add(Criteria.where("time").lte(filter.maxTime()));
          }
          if (filter.authorId() != null) {
               criteria.add(Criteria.where("userID").is(filter.authorId()));
          }
          CatalogFilters.calorieRange(filter.minCalo(), filter.maxCalo()).ifPresent(criteria::add);
          boolean hasText = filter.q() != null;
          Page<Exercise> page = CatalogSearch.find(mongoTemplate, Exercise.class, criteria, filter.q(),
                    CatalogSort.parse(sort, hasText), "nameExer", pageable);
          return PageResponse.from(page, this::toResponses);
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
