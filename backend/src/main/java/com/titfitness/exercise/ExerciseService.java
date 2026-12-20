package com.titfitness.exercise;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.common.reaction.Reaction;
import com.titfitness.common.reaction.ReactionResponse;
import com.titfitness.common.reaction.ReactionService;
import com.titfitness.common.security.CurrentUser;
import com.titfitness.common.web.CatalogFacets;
import com.titfitness.common.web.CatalogFilters;
import com.titfitness.common.web.CatalogSearch;
import com.titfitness.common.web.CatalogSort;
import com.titfitness.common.web.PageResponse;
import com.titfitness.exercise.dto.ExerciseFacets;
import com.titfitness.exercise.dto.ExerciseFilter;
import com.titfitness.exercise.dto.ExerciseRequest;
import com.titfitness.exercise.dto.ExerciseResponse;
import com.titfitness.user.PrivacySettings;
import com.titfitness.user.UserService;
import com.titfitness.common.visibility.Visibility;
import com.titfitness.social.visibility.VisibilityPolicy;
import com.titfitness.social.ContentType;
import com.titfitness.social.feed.ActivityService;
import com.titfitness.user.UserStatsUpdater;
import com.titfitness.user.dto.PublicUserResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ExerciseService {

     /** Calorie chips of the exercise library (kcal burned in the exercise's time, both bounds inclusive). */
     static final List<CatalogFacets.CalorieRange> CALORIE_RANGES = List.of(
               new CatalogFacets.CalorieRange("UNDER_50", null, 49),
               new CatalogFacets.CalorieRange("FROM_50_TO_100", 50, 100),
               new CatalogFacets.CalorieRange("OVER_100", 101, null));


     private final ExerciseRepository exerciseRepository;
     private final UserService userService;
     private final UserStatsUpdater userStats;
     private final VisibilityPolicy visibilityPolicy;
     private final ActivityService activities;
     private final MongoTemplate mongoTemplate;
     private final ReactionService reactionService;

     /** One page of exercises that match every given filter; {@code null} filters are ignored. */
     /**
      * @param viewerId the caller, or {@code null} when anonymous; needed for the liked / saved filters and for
      *                 likedByMe / savedByMe
      */
     public PageResponse<ExerciseResponse> find(ExerciseFilter filter, String sort, Pageable pageable, String viewerId) {
          CatalogFacets.Filters filters = filters(filter, viewerId);
          Page<Exercise> page = CatalogSearch.find(mongoTemplate, Exercise.class, filters.all(), filter.q(),
                    CatalogSort.parse(sort, filter.q() != null), "nameExer", pageable);
          return PageResponse.from(page, items -> toResponses(items, viewerId));
     }

     /** Counts for the filter chips: types, difficulties and calorie ranges, under the other active filters. */
     public ExerciseFacets facets(ExerciseFilter filter, String viewerId) {
          CatalogFacets.Filters filters = filters(filter, viewerId);
          String collection = mongoTemplate.getCollectionName(Exercise.class);
          return new ExerciseFacets(
                    CatalogFacets.total(mongoTemplate, collection, filters),
                    CatalogFacets.countBy(mongoTemplate, collection, filters, "type", "typeExer"),
                    CatalogFacets.countBy(mongoTemplate, collection, filters, "difficulty", "difficulty"),
                    CatalogFacets.countCalories(mongoTemplate, collection, filters, "calories", CALORIE_RANGES));
     }

     /**
      * The filters of a request, split by dimension so the facets can leave one out.
      * The liked / saved filters need a login.
      */
     private CatalogFacets.Filters filters(ExerciseFilter filter, String viewerId) {
          List<Criteria> base = new ArrayList<>();
          if (filter.liked() || filter.saved()) {
               if (viewerId == null) {
                    throw new AuthenticationCredentialsNotFoundException("Log in to see what you liked or saved");
               }
               if (filter.liked()) {
                    base.add(ReactionService.by(Reaction.LIKE, viewerId));
               }
               if (filter.saved()) {
                    base.add(ReactionService.by(Reaction.SAVE, viewerId));
               }
          }
          // FOLLOWERS items only appear when listing one author's items (profile), never in the library.
          base.add(filter.authorId() != null
                    ? visibilityPolicy.ofAuthor(viewerId, "userID", filter.authorId(), Visibility.PUBLIC)
                    : VisibilityPolicy.library(viewerId, "userID", Visibility.PUBLIC));
          if (filter.maxTime() != null) {
               base.add(Criteria.where("time").lte(filter.maxTime()));
          }
          Map<String, Criteria> dimensions = new LinkedHashMap<>();
          dimensions.put("type", filter.type() == null ? null : Criteria.where("typeExer").is(filter.type()));
          dimensions.put("difficulty",
                    filter.difficulty() == null ? null : Criteria.where("difficulty").is(filter.difficulty()));
          dimensions.put("calories", CatalogFilters.calorieRange(filter.minCalo(), filter.maxCalo()).orElse(null));
          return new CatalogFacets.Filters(base, dimensions, filter.q());
     }

     /** 404 also when the caller may not see it. */
     public ExerciseResponse findById(String id, String viewerId) {
          return toResponse(getVisible(id, viewerId), viewerId);
     }

     public ExerciseResponse create(ExerciseRequest request, CurrentUser currentUser) {
          Exercise exercise = new Exercise();
          exercise.setUserId(currentUser.id());
          apply(request, exercise);
          exercise.setVisibility(request.visibility() != null ? request.visibility()
                    : PrivacySettings.of(userService.getById(currentUser.id())).defaultVisibility().exercise());
          Exercise saved = exerciseRepository.save(exercise);
          activities.shared(ContentType.EXERCISE, saved.getId(), saved.getUserId(), saved.getVisibility(), saved.getCreatedAt());
          return toResponse(saved, currentUser.id());
     }

     public ExerciseResponse update(String id, ExerciseRequest request, CurrentUser currentUser) {
          Exercise exercise = getExercise(id);
          currentUser.requireOwnerOrAdmin(exercise.getUserId());
          apply(request, exercise);
          if (request.visibility() != null) {
               exercise.setVisibility(request.visibility());
          }
          Exercise saved = exerciseRepository.save(exercise);
          activities.shared(ContentType.EXERCISE, saved.getId(), saved.getUserId(), saved.getVisibility(), null);
          return toResponse(saved, currentUser.id());
     }

     /** Like / unlike or save / unsave; idempotent. */
     public ReactionResponse react(String id, Reaction reaction, String userId, boolean on) {
          getVisible(id, userId);
          return reactionService.set(Exercise.class, id, reaction, userId, on);
     }

     public void delete(String id, CurrentUser currentUser) {
          Exercise exercise = getExercise(id);
          currentUser.requireOwnerOrAdmin(exercise.getUserId());
          exerciseRepository.delete(exercise);
          activities.removed(ContentType.EXERCISE, exercise.getId());
          // Likes on a deleted item no longer count for its author.
          userStats.add(exercise.getUserId(), UserStatsUpdater.LIKES_RECEIVED, -exercise.likeCount());
     }

     /** The item if the viewer may see it; otherwise 404, as if it did not exist. */
     public Exercise getVisible(String id, String viewerId) {
          Exercise exercise = getExercise(id);
          if (!visibilityPolicy.canView(viewerId, exercise.getUserId(), exercise.getVisibility(), Visibility.PUBLIC)) {
               throw new ResourceNotFoundException("Exercise " + id + " not found");
          }
          return exercise;
     }

     private Exercise getExercise(String id) {
          return exerciseRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Exercise " + id + " not found"));
     }

     private ExerciseResponse toResponse(Exercise exercise, String viewerId) {
          return toResponses(List.of(exercise), viewerId).getFirst();
     }

     /** Responses for many items, authors loaded in one query. */
     public List<ExerciseResponse> toResponses(List<Exercise> exercises, String viewerId) {
          Map<String, PublicUserResponse> authors = userService.publicProfiles(
                    exercises.stream().map(Exercise::getUserId).toList());
          return exercises.stream()
                    .map(exercise -> ExerciseResponse.from(exercise, authors.get(exercise.getUserId()), viewerId))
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
