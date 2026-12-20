package com.titfitness.social.feed;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.common.web.Cursor;
import com.titfitness.common.web.CursorPage;
import com.titfitness.exercise.Exercise;
import com.titfitness.exercise.ExerciseService;
import com.titfitness.exercise.dto.ExerciseResponse;
import com.titfitness.food.Food;
import com.titfitness.food.FoodService;
import com.titfitness.food.dto.FoodResponse;
import com.titfitness.plan.Plan;
import com.titfitness.plan.PlanService;
import com.titfitness.plan.dto.PlanResponse;
import com.titfitness.social.ContentType;
import com.titfitness.social.dto.FeedItem;
import com.titfitness.social.follow.FollowService;
import com.titfitness.social.visibility.VisibilityPolicy;
import com.titfitness.user.UserService;
import com.titfitness.user.dto.PublicUserResponse;

import lombok.RequiredArgsConstructor;

/**
 * The "Đang theo dõi" feed, built when read (fan-out on read): the activities of the accounts the viewer follows,
 * filtered by visibility, newest first, then the items loaded in one query per type. Nothing is written per
 * follower when someone posts, which suits a small number of follows per user and keeps unfollow instant. With
 * thousands of follows per user it would be time to switch to fan-out on write (one inbox entry per follower).
 */
@Service
@RequiredArgsConstructor
public class FeedService {

     private final MongoTemplate mongoTemplate;
     private final FollowService followService;
     private final UserService userService;
     private final FoodService foodService;
     private final ExerciseService exerciseService;
     private final PlanService planService;

     public CursorPage<FeedItem> feed(String viewerId, ContentType type, String cursorValue, int size) {
          CursorPage.checkSize(size);
          Cursor cursor = Cursor.decode(cursorValue);
          List<String> followed = followService.followingIds(viewerId);
          if (followed.isEmpty()) {
               return new CursorPage<>(List.of(), null, false);
          }
          List<Criteria> and = new ArrayList<>();
          and.add(VisibilityPolicy.forFollowers("actorId", followed, Visibility.PRIVATE));
          if (type != null) {
               and.add(Criteria.where("type").is(type));
          }
          if (cursor != null) {
               and.add(cursor.after("createdAt"));
          }
          List<Activity> activities = mongoTemplate.find(Query.query(new Criteria().andOperator(and))
                    .with(Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("_id"))).limit(size + 1), Activity.class);
          return CursorPage.of(activities, size, Activity::getCreatedAt, Activity::getId,
                    page -> items(page, viewerId));
     }

     /** Loads the items of a page in one query per type; activities whose item is gone are left out. */
     private List<FeedItem> items(List<Activity> activities, String viewerId) {
          Map<String, FoodResponse> foods = load(activities, ContentType.FOOD, Food.class,
                    list -> foodService.toResponses(list, viewerId), FoodResponse::id);
          Map<String, ExerciseResponse> exercises = load(activities, ContentType.EXERCISE, Exercise.class,
                    list -> exerciseService.toResponses(list, viewerId), ExerciseResponse::id);
          Map<String, PlanResponse> plans = load(activities, ContentType.PLAN, Plan.class,
                    list -> planService.toResponses(list, viewerId), PlanResponse::id);
          Map<String, PublicUserResponse> authors = userService.publicProfiles(
                    activities.stream().map(Activity::getActorId).toList());

          List<FeedItem> items = new ArrayList<>();
          for (Activity activity : activities) {
               FoodResponse food = activity.getType() == ContentType.FOOD ? foods.get(activity.getRefId()) : null;
               ExerciseResponse exercise = activity.getType() == ContentType.EXERCISE
                         ? exercises.get(activity.getRefId()) : null;
               PlanResponse plan = activity.getType() == ContentType.PLAN ? plans.get(activity.getRefId()) : null;
               if (food != null || exercise != null || plan != null) {
                    items.add(new FeedItem(activity.getId(), activity.getType(), activity.getCreatedAt(),
                              authors.get(activity.getActorId()), food, exercise, plan));
               }
          }
          return items;
     }

     private <T, R> Map<String, R> load(List<Activity> activities, ContentType type, Class<T> entity,
               Function<List<T>, List<R>> mapper, Function<R, String> id) {
          List<String> ids = activities.stream().filter(a -> a.getType() == type).map(Activity::getRefId).toList();
          if (ids.isEmpty()) {
               return Map.of();
          }
          List<T> found = mongoTemplate.find(Query.query(Criteria.where("_id").in(ids)), entity);
          return mapper.apply(found).stream().collect(Collectors.toMap(id, Function.identity()));
     }
}
