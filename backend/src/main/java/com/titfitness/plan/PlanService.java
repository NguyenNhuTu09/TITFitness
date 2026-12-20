package com.titfitness.plan;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.common.security.CurrentUser;
import com.titfitness.exercise.ExerciseRepository;
import com.titfitness.food.FoodRepository;
import com.titfitness.plan.dto.DayPlanResponse;
import com.titfitness.plan.dto.DayPlanUpdateRequest;
import com.titfitness.plan.dto.PlanDuplicateRequest;
import com.titfitness.plan.dto.PlanItemRequest;
import com.titfitness.plan.dto.PlanItemUpdateRequest;
import com.titfitness.plan.dto.PlanRequest;
import com.titfitness.plan.dto.PlanResponse;
import com.titfitness.plan.dto.PlanUpdateRequest;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.common.web.PageResponse;
import com.titfitness.social.visibility.VisibilityPolicy;
import com.titfitness.social.ContentType;
import com.titfitness.social.feed.ActivityService;
import com.titfitness.social.block.Blocks;
import com.titfitness.social.event.SocialEvents;
import org.springframework.context.ApplicationEventPublisher;
import com.titfitness.user.PrivacySettings;
import com.titfitness.user.UserService;
import com.titfitness.user.dto.PublicUserResponse;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import lombok.RequiredArgsConstructor;

/**
 * Only the owner (or an admin) can change a plan. Others may read it, and copy it, when its visibility allows
 * ({@link VisibilityPolicy}); they never see its progress or day notes. A plan the caller may not see answers 404,
 * not 403, so the API does not reveal which ids exist.
 *
 * <p>Items are changed with single atomic updates on the day document ($push, $pull, positional $set), so two
 * quick changes from the UI (e.g. ticking two meals) never overwrite each other.
 */
@Service
@RequiredArgsConstructor
public class PlanService {

     private static final String ITEMS = "items";

     private final PlanRepository planRepository;
     private final DayPlanRepository dayPlanRepository;
     private final FoodRepository foodRepository;
     private final ExerciseRepository exerciseRepository;
     private final MongoTemplate mongoTemplate;
     private final Clock clock;
     private final UserService userService;
     private final VisibilityPolicy visibilityPolicy;
     private final ActivityService activities;
     private final Blocks blocks;
     private final ApplicationEventPublisher events;

     public List<PlanResponse> findMine(CurrentUser currentUser) {
          List<Plan> plans = planRepository.findByUserIdOrderByDayStartDesc(currentUser.id());
          Map<String, List<DayPlan>> daysByPlan = dayPlanRepository
                    .findByPlanIdIn(plans.stream().map(Plan::getId).toList()).stream()
                    .collect(Collectors.groupingBy(DayPlan::getPlanId));
          return toResponses(plans, daysByPlan, currentUser.id());
     }

     /** Plans of a user that the viewer may see, newest first. */
     public PageResponse<PlanResponse> findByUser(String viewerId, String userId, Pageable pageable) {
          userService.getById(userId);
          Query query = Query.query(visibilityPolicy.ofAuthor(viewerId, "userId", userId, Visibility.PRIVATE));
          long total = mongoTemplate.count(query, Plan.class);
          List<Plan> plans = mongoTemplate.find(Query.of(query)
                    .with(Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("_id"))).with(pageable), Plan.class);
          return PageResponse.from(new PageImpl<>(plans, pageable, total), page -> toResponses(page, viewerId));
     }

     public enum ExploreSort { POPULAR, NEWEST }

     /** PUBLIC plans of everyone, most copied first (POPULAR) or newest first. */
     public PageResponse<PlanResponse> explore(String viewerId, ExploreSort sort, Pageable pageable) {
          Query query = Query.query(Criteria.where("visibility").is(Visibility.PUBLIC)
                    .and("userId").nin(blocks.blockersOf(viewerId)));
          long total = mongoTemplate.count(query, Plan.class);
          Sort order = sort == ExploreSort.POPULAR
                    ? Sort.by(Sort.Order.desc("copyCount"), Sort.Order.desc("createdAt"), Sort.Order.desc("_id"))
                    : Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("_id"));
          List<Plan> plans = mongoTemplate.find(Query.of(query).with(order).with(pageable), Plan.class);
          return PageResponse.from(new PageImpl<>(plans, pageable, total), page -> toResponses(page, viewerId));
     }

     /** Plans in a list, with item counts and owners loaded in one query each. */
     public List<PlanResponse> toResponses(List<Plan> plans, String viewerId) {
          Map<String, List<DayPlan>> daysByPlan = dayPlanRepository
                    .findByPlanIdIn(plans.stream().map(Plan::getId).toList()).stream()
                    .collect(Collectors.groupingBy(DayPlan::getPlanId));
          return toResponses(plans, daysByPlan, viewerId);
     }

     /** Readable by its owner, and by others when its visibility allows (read only). */
     public PlanResponse findById(String id, CurrentUser currentUser) {
          Plan plan = getReadablePlan(id, currentUser);
          return toResponse(plan, dayPlanRepository.findByPlanIdOrderByDateAsc(plan.getId()), currentUser.id());
     }

     /** Creates the plan and one empty day plan per calendar day, saved in a single batch insert. */
     public PlanResponse create(PlanRequest request, CurrentUser currentUser) {
          Plan plan = new Plan();
          plan.setUserId(currentUser.id());
          plan.setPlanName(request.planName());
          plan.setDayStart(request.dayStart());
          plan.setDayEnd(request.dayEnd());
          plan.setDescPlan(request.descPlan());
          plan.setStatus(PlanStatus.IN_PROGRESS);
          plan.setVisibility(request.visibility() != null ? request.visibility()
                    : PrivacySettings.of(userService.getById(currentUser.id())).defaultVisibility().plan());
          Plan saved = planRepository.save(plan);
          dayPlanRepository.saveAll(emptyDays(saved));
          activities.shared(ContentType.PLAN, saved.getId(), saved.getUserId(), saved.getVisibility(), null);
          return toResponse(saved, List.of(), currentUser.id());
     }

     public PlanResponse update(String id, PlanUpdateRequest request, CurrentUser currentUser) {
          Plan plan = getOwnedPlan(id, currentUser);
          if (request.planName() != null) {
               plan.setPlanName(request.planName().trim());
          }
          if (request.descPlan() != null) {
               plan.setDescPlan(request.descPlan());
          }
          if (request.status() != null) {
               plan.setStatus(request.status());
          }
          if (request.visibility() != null) {
               plan.setVisibility(request.visibility());
          }
          Plan saved = planRepository.save(plan);
          activities.shared(ContentType.PLAN, saved.getId(), saved.getUserId(), saved.getVisibility(), null);
          return toResponse(saved, dayPlanRepository.findByPlanIdOrderByDateAsc(saved.getId()), currentUser.id());
     }

     /**
      * Copies the plan to new dates: same days and items (not done), no notes or extra calories. Works on someone
      * else's plan the caller may see ("Dùng kế hoạch này"): the copy is the caller's, PRIVATE, remembers where it
      * came from, and the source's copyCount goes up by one.
      */
     public PlanResponse duplicate(String id, PlanDuplicateRequest request, CurrentUser currentUser) {
          Plan source = getReadablePlan(id, currentUser);
          boolean fromOther = !currentUser.id().equals(source.getUserId());
          long length = ChronoUnit.DAYS.between(source.getDayStart(), source.getDayEnd());
          Plan copy = new Plan();
          copy.setUserId(currentUser.id());
          copy.setPlanName(request.planName() != null && !request.planName().isBlank()
                    ? request.planName().trim()
                    : source.getPlanName() + " (bản sao)");
          copy.setDescPlan(source.getDescPlan());
          copy.setDayStart(request.dayStart());
          copy.setDayEnd(request.dayStart().plusDays(length));
          copy.setStatus(PlanStatus.IN_PROGRESS);
          copy.setVisibility(Visibility.PRIVATE);
          if (fromOther) {
               copy.setCopiedFrom(new Plan.CopiedFrom(source.getId(), source.getUserId()));
          }
          Plan saved = planRepository.save(copy);

          List<DayPlan> sourceDays = dayPlanRepository.findByPlanIdOrderByDateAsc(source.getId());
          List<DayPlan> days = emptyDays(saved);
          for (DayPlan sourceDay : sourceDays) {
               int offset = (int) ChronoUnit.DAYS.between(source.getDayStart(), sourceDay.getDate());
               if (offset >= 0 && offset < days.size() && sourceDay.getItems() != null) {
                    days.get(offset).setItems(new ArrayList<>(
                              sourceDay.getItems().stream().map(PlanItemFactory::copyOf).toList()));
               }
          }
          dayPlanRepository.saveAll(days);
          if (fromOther) {
               mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(source.getId())),
                         new Update().inc("copyCount", 1), Plan.class);
               events.publishEvent(new SocialEvents.PlanCopied(source.getId(), source.getUserId(), currentUser.id()));
          }
          return toResponse(saved, days, currentUser.id());
     }

     public void delete(String id, CurrentUser currentUser) {
          Plan plan = getOwnedPlan(id, currentUser);
          dayPlanRepository.deleteByPlanId(plan.getId());
          planRepository.delete(plan);
          activities.removed(ContentType.PLAN, plan.getId());
     }

     /** Others see the days without progress: items not done or skipped, and no day notes. */
     public List<DayPlanResponse> findDays(String planId, CurrentUser currentUser) {
          Plan plan = getReadablePlan(planId, currentUser);
          boolean owner = isOwnerOrAdmin(plan, currentUser);
          return dayPlanRepository.findByPlanIdOrderByDateAsc(plan.getId()).stream()
                    .map(day -> owner ? day : withoutProgress(day))
                    .map(DayPlanResponse::from)
                    .toList();
     }

     /** Clears the owner's progress on a loaded day (never saved). */
     private static DayPlan withoutProgress(DayPlan day) {
          day.setNote(null);
          if (day.getItems() != null) {
               day.getItems().forEach(item -> {
                    item.setDone(false);
                    item.setSkipped(false);
                    item.setDoneAt(null);
               });
          }
          return day;
     }

     public DayPlanResponse updateDay(String planId, String dayId, DayPlanUpdateRequest request,
               CurrentUser currentUser) {
          DayPlan day = getOwnedDay(planId, dayId, currentUser);
          if (request.note() != null) {
               day.setNote(request.note());
          }
          if (request.extraCaloIn() != null) {
               day.setExtraCaloIn(request.extraCaloIn());
          }
          if (request.extraCaloOut() != null) {
               day.setExtraCaloOut(request.extraCaloOut());
          }
          return DayPlanResponse.from(dayPlanRepository.save(day));
     }

     /** Adds a meal or workout, copying its name, image and calories from the catalog. */
     public DayPlanResponse addItem(String planId, String dayId, PlanItemRequest request, CurrentUser currentUser) {
          DayPlan day = getOwnedDay(planId, dayId, currentUser);
          PlanItem item = switch (request.kind()) {
               case MEAL -> PlanItemFactory.meal(foodRepository.findById(request.refId())
                         .filter(food -> visibilityPolicy.canView(currentUser.id(), food.getUserId(),
                                   food.getVisibility(), Visibility.PUBLIC))
                         .orElseThrow(() -> new ResourceNotFoundException("Food " + request.refId() + " not found")),
                         request);
               case WORKOUT -> PlanItemFactory.workout(exerciseRepository.findById(request.refId())
                         .filter(exercise -> visibilityPolicy.canView(currentUser.id(), exercise.getUserId(),
                                   exercise.getVisibility(), Visibility.PUBLIC))
                         .orElseThrow(() -> new ResourceNotFoundException("Exercise " + request.refId() + " not found")),
                         request);
          };
          mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(day.getId())),
                    new Update().push(ITEMS, item), DayPlan.class);
          return DayPlanResponse.from(reload(day.getId()));
     }

     /**
      * Changes an item in place, or moves it to another day of the same plan when {@code dayId} is given.
      *
      * @return the day the item is in afterwards
      */
     public DayPlanResponse updateItem(String planId, String dayId, String itemId, PlanItemUpdateRequest request,
               CurrentUser currentUser) {
          DayPlan day = getOwnedDay(planId, dayId, currentUser);
          PlanItem item = findItem(day, itemId);
          apply(request, item);

          if (request.dayId() != null && !request.dayId().equals(day.getId())) {
               DayPlan target = getOwnedDay(planId, request.dayId(), currentUser);
               mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(day.getId())),
                         new Update().pull(ITEMS, Query.query(Criteria.where("id").is(itemId)).getQueryObject()),
                         DayPlan.class);
               mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(target.getId())),
                         new Update().push(ITEMS, item), DayPlan.class);
               return DayPlanResponse.from(reload(target.getId()));
          }

          var result = mongoTemplate.updateFirst(
                    Query.query(Criteria.where("_id").is(day.getId()).and("items.id").is(itemId)),
                    new Update().set("items.$[it]", item).filterArray(Criteria.where("it.id").is(itemId)),
                    DayPlan.class);
          if (result.getMatchedCount() == 0) {
               throw new ResourceNotFoundException("Item " + itemId + " not found"); // removed meanwhile
          }
          return DayPlanResponse.from(reload(day.getId()));
     }

     public DayPlanResponse deleteItem(String planId, String dayId, String itemId, CurrentUser currentUser) {
          DayPlan day = getOwnedDay(planId, dayId, currentUser);
          findItem(day, itemId);
          mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(day.getId())),
                    new Update().pull(ITEMS, Query.query(Criteria.where("id").is(itemId)).getQueryObject()),
                    DayPlan.class);
          return DayPlanResponse.from(reload(day.getId()));
     }

     private void apply(PlanItemUpdateRequest request, PlanItem item) {
          if (Boolean.TRUE.equals(request.done()) && Boolean.TRUE.equals(request.skipped())) {
               throw new IllegalArgumentException("an item can't be done and skipped at once");
          }
          if (request.done() != null && request.done() != item.isDone()) {
               item.setDone(request.done());
               item.setDoneAt(request.done() ? Instant.now(clock) : null);
               if (request.done()) {
                    item.setSkipped(false);
               }
          }
          if (request.skipped() != null) {
               item.setSkipped(request.skipped());
               if (request.skipped()) {
                    item.setDone(false);
                    item.setDoneAt(null);
               }
          }
          if (request.time() != null) {
               item.setTime(request.time());
          }
          if (request.note() != null) {
               item.setNote(request.note().isBlank() ? null : request.note());
          }
          if (item.getKind() == PlanItem.Kind.MEAL) {
               if (request.mealType() != null) {
                    item.setMealType(request.mealType());
               }
               if (request.servings() != null) {
                    item.setServings(request.servings());
               }
          } else {
               if (request.minutes() != null) {
                    item.setMinutes(request.minutes());
               }
               if (request.sets() != null) {
                    item.setSets(request.sets());
               }
               if (request.reps() != null) {
                    item.setReps(request.reps());
               }
          }
          PlanItemFactory.recalculate(item);
     }

     private static PlanItem findItem(DayPlan day, String itemId) {
          return (day.getItems() == null ? List.<PlanItem>of() : day.getItems()).stream()
                    .filter(item -> itemId.equals(item.getId()))
                    .findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Item " + itemId + " not found"));
     }

     private DayPlan reload(String dayId) {
          return dayPlanRepository.findById(dayId)
                    .orElseThrow(() -> new ResourceNotFoundException("Day " + dayId + " not found"));
     }

     private PlanResponse toResponse(Plan plan, List<DayPlan> days, String viewerId) {
          return toResponses(List.of(plan), Map.of(plan.getId(), days), viewerId).getFirst();
     }

     private List<PlanResponse> toResponses(List<Plan> plans, Map<String, List<DayPlan>> daysByPlan, String viewerId) {
          List<String> userIds = new ArrayList<>();
          plans.forEach(plan -> {
               userIds.add(plan.getUserId());
               if (plan.getCopiedFrom() != null) {
                    userIds.add(plan.getCopiedFrom().ownerId());
               }
          });
          Map<String, PublicUserResponse> users = userService.publicProfiles(userIds);
          return plans.stream().map(plan -> {
               int items = 0;
               int done = 0;
               for (DayPlan day : daysByPlan.getOrDefault(plan.getId(), List.of())) {
                    if (day.getItems() != null) {
                         items += (int) day.getItems().stream().filter(PlanItem::isPlanned).count();
                         done += (int) day.getItems().stream().filter(PlanItem::isDone).count();
                    }
               }
               return PlanResponse.from(plan, items, done, users.get(plan.getUserId()),
                         plan.getUserId().equals(viewerId),
                         plan.getCopiedFrom() == null ? null : users.get(plan.getCopiedFrom().ownerId()));
          }).toList();
     }

     private static List<DayPlan> emptyDays(Plan plan) {
          List<DayPlan> days = new ArrayList<>();
          int dayNumber = 1;
          for (LocalDate date = plan.getDayStart(); !date.isAfter(plan.getDayEnd()); date = date.plusDays(1)) {
               DayPlan day = new DayPlan();
               day.setPlanId(plan.getId());
               day.setDayName("Ngày thứ " + dayNumber++);
               day.setDate(date);
               days.add(day);
          }
          return days;
     }

     private DayPlan getOwnedDay(String planId, String dayId, CurrentUser currentUser) {
          Plan plan = getOwnedPlan(planId, currentUser);
          return dayPlanRepository.findById(dayId)
                    .filter(found -> plan.getId().equals(found.getPlanId()))
                    .orElseThrow(() -> new ResourceNotFoundException("Day " + dayId + " not found in plan " + planId));
     }

     private Plan getReadablePlan(String id, CurrentUser currentUser) {
          return planRepository.findById(id)
                    .filter(plan -> isOwnerOrAdmin(plan, currentUser) || visibilityPolicy.canView(currentUser.id(),
                              plan.getUserId(), plan.getVisibility(), Visibility.PRIVATE))
                    .orElseThrow(() -> new ResourceNotFoundException("Plan " + id + " not found"));
     }

     private static boolean isOwnerOrAdmin(Plan plan, CurrentUser currentUser) {
          return currentUser.isAdmin() || currentUser.id().equals(plan.getUserId());
     }

     private Plan getOwnedPlan(String id, CurrentUser currentUser) {
          return planRepository.findById(id)
                    .filter(plan -> currentUser.isAdmin() || currentUser.id().equals(plan.getUserId()))
                    .orElseThrow(() -> new ResourceNotFoundException("Plan " + id + " not found"));
     }
}
