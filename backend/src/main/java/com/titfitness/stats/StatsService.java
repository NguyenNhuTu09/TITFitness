package com.titfitness.stats;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import com.titfitness.plan.DayPlan;
import com.titfitness.plan.Plan;
import com.titfitness.plan.PlanItem;
import com.titfitness.plan.PlanRepository;
import com.titfitness.plan.dto.PlanItemResponse;
import com.titfitness.stats.dto.DailyStats;
import com.titfitness.stats.dto.RangeStats;
import com.titfitness.stats.dto.Streak;
import com.titfitness.stats.dto.TodayItem;
import com.titfitness.stats.dto.TodayStats;
import com.titfitness.user.UserService;
import com.titfitness.user.body.BodyLog;
import com.titfitness.user.body.BodyLogRepository;
import com.titfitness.user.body.EnergyCalculator;
import com.titfitness.user.body.dto.EnergyResponse;

import lombok.RequiredArgsConstructor;

/** Daily and range statistics over all of a user's plans and weight logs. */
@Service
@RequiredArgsConstructor
public class StatsService {

     /** Longest range one request may read (a year, leap year included). */
     static final int MAX_RANGE_DAYS = 366;
     /** Default range: the last 7 days. */
     static final int DEFAULT_RANGE_DAYS = 7;

     private static final Comparator<TodayItem> BY_TIME = Comparator.comparing(
               (TodayItem entry) -> entry.item().time(), Comparator.nullsLast(Comparator.naturalOrder()));

     private final PlanRepository planRepository;
     private final BodyLogRepository bodyLogRepository;
     private final UserService userService;
     private final MongoTemplate mongoTemplate;
     private final Clock clock;

     public TodayStats today(String userId) {
          LocalDate today = LocalDate.now(clock);
          LocalTime now = LocalTime.now(clock);
          Map<String, Plan> plans = plansById(userId);

          List<DayPlan> todayDays = days(plans, today, today);
          Double latestWeight = bodyLogRepository.findFirstByUserIdOrderByDateDesc(userId)
                    .map(BodyLog::getWeightKg).orElse(null);
          boolean loggedToday = bodyLogRepository.findByUserIdAndDate(userId, today).isPresent();
          Double todayWeight = loggedToday ? latestWeight : null;
          DailyStats stats = StatsCalculator.daily(today, todayDays, todayWeight);

          List<TodayItem> items = new ArrayList<>();
          for (DayPlan day : todayDays) {
               Plan plan = plans.get(day.getPlanId());
               for (PlanItem item : day.getItems() == null ? List.<PlanItem>of() : day.getItems()) {
                    items.add(new TodayItem(plan.getId(), plan.getPlanName(), day.getId(), PlanItemResponse.from(item)));
               }
          }
          items.sort(BY_TIME);
          TodayItem next = items.stream()
                    .filter(entry -> !entry.item().done())
                    .filter(entry -> entry.item().time() != null && !entry.item().time().isBefore(now))
                    .findFirst()
                    .orElseGet(() -> items.stream().filter(entry -> !entry.item().done()).findFirst().orElse(null));

          EnergyResponse energy = EnergyCalculator.calculate(userService.getById(userId), today);
          Integer remaining = energy.target() == null ? null : energy.target() - stats.caloIn() + stats.caloOut();

          return new TodayStats(today, stats, energy, remaining, items, next, streak(plans, today), latestWeight,
                    loggedToday);
     }

     /** Stats for every day between the dates (both inclusive; default: the last 7 days up to today). */
     public RangeStats range(String userId, LocalDate from, LocalDate to) {
          LocalDate today = LocalDate.now(clock);
          LocalDate end = to == null ? today : to;
          LocalDate start = from == null ? end.minusDays(DEFAULT_RANGE_DAYS - 1) : from;
          if (start.isAfter(end)) {
               throw new IllegalArgumentException("from must not be after to");
          }
          if (start.plusDays(MAX_RANGE_DAYS - 1).isBefore(end)) {
               throw new IllegalArgumentException("a range can span at most " + MAX_RANGE_DAYS + " days");
          }

          Map<LocalDate, List<DayPlan>> byDate = days(plansById(userId), start, end).stream()
                    .collect(Collectors.groupingBy(DayPlan::getDate));
          Map<LocalDate, Double> weights = weights(userId, start, end);
          List<DailyStats> days = start.datesUntil(end.plusDays(1))
                    .map(date -> StatsCalculator.daily(date, byDate.getOrDefault(date, List.of()), weights.get(date)))
                    .toList();

          Integer target = EnergyCalculator.calculate(userService.getById(userId), today).target();
          return new RangeStats(start, end, target, days, StatsCalculator.summary(days, target));
     }

     private Streak streak(Map<String, Plan> plans, LocalDate today) {
          List<LocalDate> activeDates = days(plans, today.minusDays(MAX_RANGE_DAYS - 1), today).stream()
                    .filter(day -> day.getItems() != null && day.getItems().stream().anyMatch(PlanItem::isDone))
                    .map(DayPlan::getDate)
                    .toList();
          return StatsCalculator.streak(activeDates, today);
     }

     private Map<String, Plan> plansById(String userId) {
          return planRepository.findByUserIdOrderByDayStartDesc(userId).stream()
                    .collect(Collectors.toMap(Plan::getId, Function.identity()));
     }

     /** Day plans of the given plans between the dates, both inclusive. */
     private List<DayPlan> days(Map<String, Plan> plans, LocalDate from, LocalDate to) {
          if (plans.isEmpty()) {
               return List.of();
          }
          Query query = Query.query(Criteria.where("planId").in(plans.keySet()).and("date").gte(from).lte(to));
          return mongoTemplate.find(query, DayPlan.class);
     }

     private Map<LocalDate, Double> weights(String userId, LocalDate from, LocalDate to) {
          Query query = Query.query(Criteria.where("userId").is(userId).and("date").gte(from).lte(to))
                    .with(Sort.by("date"));
          return mongoTemplate.find(query, BodyLog.class).stream()
                    .collect(Collectors.toMap(BodyLog::getDate, BodyLog::getWeightKg, (first, second) -> second));
     }
}
