package com.titfitness.user.body;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.user.User;
import com.titfitness.user.UserRepository;
import com.titfitness.user.UserService;
import com.titfitness.user.body.dto.BodyLogRequest;
import com.titfitness.user.body.dto.BodyLogResponse;
import com.titfitness.user.body.dto.BodyProfileRequest;
import com.titfitness.user.body.dto.BodyProfileResponse;
import com.titfitness.user.body.dto.EnergyResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BodyService {

     /** Longest range one request may read, so a chart query stays bounded. */
     static final int MAX_RANGE_DAYS = 366 * 2;

     private final UserService userService;
     private final UserRepository userRepository;
     private final BodyLogRepository bodyLogRepository;
     private final Clock clock;

     public BodyProfileResponse getProfile(String userId) {
          return BodyProfileResponse.from(userService.getById(userId).getBody());
     }

     /** Replaces the body profile. A new weight is also logged for today, so the weight chart follows it. */
     public BodyProfileResponse updateProfile(String userId, BodyProfileRequest request) {
          User user = userService.getById(userId);
          Double previousWeight = user.getBody() == null ? null : user.getBody().getWeightKg();
          BodyProfile body = new BodyProfile();
          body.setHeightCm(request.heightCm());
          body.setWeightKg(request.weightKg());
          body.setActivityLevel(request.activityLevel());
          body.setGoal(request.goal());
          body.setDailyCalorieTarget(request.dailyCalorieTarget());
          user.setBody(body);
          userRepository.save(user);
          if (request.weightKg() != null && !request.weightKg().equals(previousWeight)) {
               upsertLog(userId, today(), request.weightKg(), null);
          }
          return BodyProfileResponse.from(body);
     }

     public EnergyResponse energy(String userId) {
          return EnergyCalculator.calculate(userService.getById(userId), today());
     }

     /** Logs the weight for a day (today by default); logging the same day again replaces the entry. */
     public BodyLogResponse log(String userId, BodyLogRequest request) {
          LocalDate date = request.date() == null ? today() : request.date();
          if (date.isAfter(today())) {
               throw new IllegalArgumentException("date must not be in the future");
          }
          BodyLog log = upsertLog(userId, date, request.weightKg(), request.note());
          syncCurrentWeight(userId);
          return BodyLogResponse.from(log);
     }

     /** Entries between the dates (both inclusive, defaults: the last 90 days), oldest first. */
     public List<BodyLogResponse> logs(String userId, LocalDate from, LocalDate to) {
          LocalDate end = to == null ? today() : to;
          LocalDate start = from == null ? end.minusDays(89) : from;
          if (start.isAfter(end)) {
               throw new IllegalArgumentException("from must not be after to");
          }
          if (start.plusDays(MAX_RANGE_DAYS).isBefore(end)) {
               throw new IllegalArgumentException("a range can span at most " + MAX_RANGE_DAYS + " days");
          }
          return bodyLogRepository.findByUserIdAndDateBetween(userId, start.minusDays(1), end.plusDays(1),
                    Sort.by("date")).stream().map(BodyLogResponse::from).toList();
     }

     /** Someone else's entry answers 404, like a missing one. */
     public void deleteLog(String userId, String logId) {
          BodyLog log = bodyLogRepository.findById(logId)
                    .filter(found -> found.getUserId().equals(userId))
                    .orElseThrow(() -> new ResourceNotFoundException("Body log " + logId + " not found"));
          bodyLogRepository.delete(log);
          syncCurrentWeight(userId);
     }

     private BodyLog upsertLog(String userId, LocalDate date, Double weightKg, String note) {
          BodyLog log = bodyLogRepository.findByUserIdAndDate(userId, date).orElseGet(BodyLog::new);
          log.setUserId(userId);
          log.setDate(date);
          log.setWeightKg(weightKg);
          log.setNote(note);
          return bodyLogRepository.save(log);
     }

     /** The profile weight follows the most recent log entry. */
     private void syncCurrentWeight(String userId) {
          bodyLogRepository.findFirstByUserIdOrderByDateDesc(userId).ifPresent(latest -> {
               User user = userService.getById(userId);
               BodyProfile body = user.getBody() == null ? new BodyProfile() : user.getBody();
               if (!latest.getWeightKg().equals(body.getWeightKg())) {
                    body.setWeightKg(latest.getWeightKg());
                    user.setBody(body);
                    userRepository.save(user);
               }
          });
     }

     private LocalDate today() {
          return LocalDate.now(clock);
     }
}
