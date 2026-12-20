package com.titfitness.social.profile;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.exercise.Exercise;
import com.titfitness.social.visibility.VisibilityPolicy;
import com.titfitness.food.Food;
import com.titfitness.plan.Plan;
import com.titfitness.social.dto.FollowState;
import com.titfitness.social.dto.ProfileResponse;
import com.titfitness.social.block.Blocks;
import com.titfitness.social.follow.Follow;
import com.titfitness.social.follow.FollowService;
import com.titfitness.user.PrivacySettings;
import com.titfitness.user.User;
import com.titfitness.user.UserStats;
import com.titfitness.user.body.BodyProfile;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProfileService {

     private final FollowService followService;
     private final MongoTemplate mongoTemplate;
     private final VisibilityPolicy visibilityPolicy;
     private final Blocks blocks;

     public ProfileResponse profile(String viewerId, String userId) {
          User user = followService.visibleUser(viewerId, userId);
          Follow follow = followService.find(viewerId, userId);
          ProfileAccess access = ProfileAccess.of(viewerId, user, follow);
          UserStats stats = UserStats.of(user);

          ProfileResponse.Counts counts = new ProfileResponse.Counts(
                    stats.getFollowers(),
                    stats.getFollowing(),
                    access.content() ? count(Food.class, "userID", viewerId, userId, Visibility.PUBLIC) : 0,
                    access.content() ? count(Exercise.class, "userID", viewerId, userId, Visibility.PUBLIC) : 0,
                    access.content() ? count(Plan.class, "userId", viewerId, userId, Visibility.PRIVATE) : 0,
                    stats.getLikesReceived());
          ProfileResponse.Relationship relationship = new ProfileResponse.Relationship(
                    access.self(),
                    access.self() ? FollowState.NONE : FollowState.of(follow),
                    !access.self() && followService.isFollowing(userId, viewerId),
                    blocks.blocked(viewerId, userId));
          ProfileResponse.CanView canView = new ProfileResponse.CanView(access.content(), access.content(),
                    access.content(), access.followLists(), access.body());
          return new ProfileResponse(user.getId(), user.getUserName(), user.getLastFirstName(), user.getAvatar(),
                    user.getBio(), PrivacySettings.of(user).isPrivate(), counts, relationship, canView,
                    access.body() ? body(user.getBody()) : null, user.getCreatedAt());
     }

     /** Items of the user that the viewer may see. */
     private long count(Class<?> type, String authorField, String viewerId, String userId, Visibility missingAs) {
          return mongoTemplate.count(Query.query(visibilityPolicy.ofAuthor(viewerId, authorField, userId, missingAs)),
                    type);
     }

     private static ProfileResponse.Body body(BodyProfile body) {
          return body == null ? null : new ProfileResponse.Body(body.getGoal(), body.getHeightCm(), body.getWeightKg());
     }
}
