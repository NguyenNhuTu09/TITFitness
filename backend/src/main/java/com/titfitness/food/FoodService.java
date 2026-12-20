package com.titfitness.food;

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
import com.titfitness.common.web.CatalogFacets;
import com.titfitness.common.web.CatalogFilters;
import com.titfitness.common.web.CatalogSearch;
import com.titfitness.common.web.CatalogSort;
import com.titfitness.common.web.PageResponse;
import com.titfitness.food.dto.FoodFacets;
import com.titfitness.food.dto.FoodFilter;
import com.titfitness.common.security.CurrentUser;
import com.titfitness.food.dto.FoodRequest;
import com.titfitness.food.dto.FoodResponse;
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
public class FoodService {

     /** Calorie chips of the food library (kcal per serving, both bounds inclusive). */
     static final List<CatalogFacets.CalorieRange> CALORIE_RANGES = List.of(
               new CatalogFacets.CalorieRange("UNDER_300", null, 299),
               new CatalogFacets.CalorieRange("FROM_300_TO_500", 300, 500),
               new CatalogFacets.CalorieRange("OVER_500", 501, null));


     private final FoodRepository foodRepository;
     private final MongoTemplate mongoTemplate;
     private final ReactionService reactionService;
     private final UserService userService;
     private final UserStatsUpdater userStats;
     private final VisibilityPolicy visibilityPolicy;
     private final ActivityService activities;

     /** One page of foods that match every given filter; {@code null} filters are ignored. */
     /**
      * @param viewerId the caller, or {@code null} when anonymous; needed for the liked / saved filters and for
      *                 likedByMe / savedByMe
      */
     public PageResponse<FoodResponse> find(FoodFilter filter, String sort, Pageable pageable, String viewerId) {
          CatalogFacets.Filters filters = filters(filter, viewerId);
          Page<Food> page = CatalogSearch.find(mongoTemplate, Food.class, filters.all(), filter.q(),
                    CatalogSort.parse(sort, filter.q() != null), "nameFood", pageable);
          return PageResponse.from(page, items -> toResponses(items, viewerId));
     }

     /** Counts for the filter chips: types, countries and calorie ranges, under the other active filters. */
     public FoodFacets facets(FoodFilter filter, String viewerId) {
          CatalogFacets.Filters filters = filters(filter, viewerId);
          String collection = mongoTemplate.getCollectionName(Food.class);
          return new FoodFacets(
                    CatalogFacets.total(mongoTemplate, collection, filters),
                    CatalogFacets.countBy(mongoTemplate, collection, filters, "type", "typeFood"),
                    CatalogFacets.countBy(mongoTemplate, collection, filters, "country", "country"),
                    CatalogFacets.countCalories(mongoTemplate, collection, filters, "calories", CALORIE_RANGES));
     }

     /**
      * The filters of a request, split by dimension so the facets can leave one out.
      * The liked / saved filters need a login.
      */
     private CatalogFacets.Filters filters(FoodFilter filter, String viewerId) {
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
          Map<String, Criteria> dimensions = new LinkedHashMap<>();
          dimensions.put("type", filter.type() == null ? null : Criteria.where("typeFood").is(filter.type()));
          dimensions.put("country", filter.country() == null ? null : Criteria.where("country").is(filter.country()));
          dimensions.put("calories", CatalogFilters.calorieRange(filter.minCalo(), filter.maxCalo()).orElse(null));
          return new CatalogFacets.Filters(base, dimensions, filter.q());
     }

     /** 404 also when the caller may not see it. */
     public FoodResponse findById(String id, String viewerId) {
          return toResponse(getVisible(id, viewerId), viewerId);
     }

     public FoodResponse create(FoodRequest request, CurrentUser currentUser) {
          Food food = new Food();
          food.setUserId(currentUser.id());
          apply(request, food);
          food.setVisibility(request.visibility() != null ? request.visibility()
                    : PrivacySettings.of(userService.getById(currentUser.id())).defaultVisibility().food());
          Food saved = foodRepository.save(food);
          activities.shared(ContentType.FOOD, saved.getId(), saved.getUserId(), saved.getVisibility(), saved.getCreatedAt());
          return toResponse(saved, currentUser.id());
     }

     public FoodResponse update(String id, FoodRequest request, CurrentUser currentUser) {
          Food food = getFood(id);
          currentUser.requireOwnerOrAdmin(food.getUserId());
          apply(request, food);
          if (request.visibility() != null) {
               food.setVisibility(request.visibility());
          }
          Food saved = foodRepository.save(food);
          activities.shared(ContentType.FOOD, saved.getId(), saved.getUserId(), saved.getVisibility(), null);
          return toResponse(saved, currentUser.id());
     }

     /** Like / unlike or save / unsave; idempotent. */
     public ReactionResponse react(String id, Reaction reaction, String userId, boolean on) {
          getVisible(id, userId);
          return reactionService.set(Food.class, id, reaction, userId, on);
     }

     public void delete(String id, CurrentUser currentUser) {
          Food food = getFood(id);
          currentUser.requireOwnerOrAdmin(food.getUserId());
          foodRepository.delete(food);
          activities.removed(ContentType.FOOD, food.getId());
          // Likes on a deleted item no longer count for its author.
          userStats.add(food.getUserId(), UserStatsUpdater.LIKES_RECEIVED, -food.likeCount());
     }

     /** The item if the viewer may see it; otherwise 404, as if it did not exist. */
     public Food getVisible(String id, String viewerId) {
          Food food = getFood(id);
          if (!visibilityPolicy.canView(viewerId, food.getUserId(), food.getVisibility(), Visibility.PUBLIC)) {
               throw new ResourceNotFoundException("Food " + id + " not found");
          }
          return food;
     }

     private Food getFood(String id) {
          return foodRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Food " + id + " not found"));
     }

     private FoodResponse toResponse(Food food, String viewerId) {
          return toResponses(List.of(food), viewerId).getFirst();
     }

     /** Responses for many items, authors loaded in one query. */
     public List<FoodResponse> toResponses(List<Food> foods, String viewerId) {
          Map<String, PublicUserResponse> authors = userService.publicProfiles(
                    foods.stream().map(Food::getUserId).toList());
          return foods.stream()
                    .map(food -> FoodResponse.from(food, authors.get(food.getUserId()), viewerId))
                    .toList();
     }

     private static void apply(FoodRequest request, Food food) {
          food.setNameFood(request.nameFood());
          food.setTypeFood(request.typeFood());
          food.setImageFood(request.imageFood());
          food.setSupport(request.support());
          food.setRation(request.ration());
          food.setCalo(request.calo());
          food.setMainMaterial(request.mainMaterial());
          food.setAuxiliaryMaterials(request.auxiliaryMaterials());
          food.setAdditives(request.additives());
          food.setCookingMethod(request.cookingMethod());
          food.setDescFood(request.descFood());
          food.setCountry(request.country());
          food.setPreparationMethods(request.preparationMethods() == null
                    ? List.of()
                    : request.preparationMethods().stream()
                              .map(step -> new Food.PreparationMethod(step.imageCook(), step.descCook()))
                              .toList());
     }
}
