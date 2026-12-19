package com.titfitness.food;

import java.util.ArrayList;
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
import com.titfitness.common.web.CatalogFilters;
import com.titfitness.common.web.CatalogSearch;
import com.titfitness.common.web.CatalogSort;
import com.titfitness.common.web.PageResponse;
import com.titfitness.food.dto.FoodFilter;
import com.titfitness.common.security.CurrentUser;
import com.titfitness.food.dto.FoodRequest;
import com.titfitness.food.dto.FoodResponse;
import com.titfitness.user.UserService;
import com.titfitness.user.dto.PublicUserResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class FoodService {

     private final FoodRepository foodRepository;
     private final MongoTemplate mongoTemplate;
     private final ReactionService reactionService;
     private final UserService userService;

     /** One page of foods that match every given filter; {@code null} filters are ignored. */
     /**
      * @param viewerId the caller, or {@code null} when anonymous; needed for the liked / saved filters and for
      *                 likedByMe / savedByMe
      */
     public PageResponse<FoodResponse> find(FoodFilter filter, String sort, Pageable pageable, String viewerId) {
          List<Criteria> criteria = new ArrayList<>();
          if (filter.liked() || filter.saved()) {
               if (viewerId == null) {
                    throw new AuthenticationCredentialsNotFoundException("Log in to see what you liked or saved");
               }
               if (filter.liked()) {
                    criteria.add(ReactionService.by(Reaction.LIKE, viewerId));
               }
               if (filter.saved()) {
                    criteria.add(ReactionService.by(Reaction.SAVE, viewerId));
               }
          }
          if (filter.type() != null) {
               criteria.add(Criteria.where("typeFood").is(filter.type()));
          }
          if (filter.country() != null) {
               criteria.add(Criteria.where("country").is(filter.country()));
          }
          if (filter.authorId() != null) {
               criteria.add(Criteria.where("userID").is(filter.authorId()));
          }
          CatalogFilters.calorieRange(filter.minCalo(), filter.maxCalo()).ifPresent(criteria::add);
          boolean hasText = filter.q() != null;
          Page<Food> page = CatalogSearch.find(mongoTemplate, Food.class, criteria, filter.q(),
                    CatalogSort.parse(sort, hasText), "nameFood", pageable);
          return PageResponse.from(page, items -> toResponses(items, viewerId));
     }

     public FoodResponse findById(String id, String viewerId) {
          return toResponse(getFood(id), viewerId);
     }

     public FoodResponse create(FoodRequest request, CurrentUser currentUser) {
          Food food = new Food();
          food.setUserId(currentUser.id());
          apply(request, food);
          return toResponse(foodRepository.save(food), currentUser.id());
     }

     public FoodResponse update(String id, FoodRequest request, CurrentUser currentUser) {
          Food food = getFood(id);
          currentUser.requireOwnerOrAdmin(food.getUserId());
          apply(request, food);
          return toResponse(foodRepository.save(food), currentUser.id());
     }

     /** Like / unlike or save / unsave; idempotent. */
     public ReactionResponse react(String id, Reaction reaction, String userId, boolean on) {
          return reactionService.set(Food.class, id, reaction, userId, on);
     }

     public void delete(String id, CurrentUser currentUser) {
          Food food = getFood(id);
          currentUser.requireOwnerOrAdmin(food.getUserId());
          foodRepository.delete(food);
     }

     private Food getFood(String id) {
          return foodRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Food " + id + " not found"));
     }

     private FoodResponse toResponse(Food food, String viewerId) {
          return toResponses(List.of(food), viewerId).getFirst();
     }

     private List<FoodResponse> toResponses(List<Food> foods, String viewerId) {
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
