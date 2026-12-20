package com.titfitness.social.follow;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;
import java.util.regex.Pattern;

import org.bson.Document;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationOperation;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.common.web.Cursor;
import com.titfitness.social.block.Blocks;
import com.titfitness.social.event.SocialEvents;
import com.titfitness.common.web.CursorPage;
import com.titfitness.social.dto.FollowResult;
import com.titfitness.social.dto.FollowState;
import com.titfitness.social.dto.UserCard;
import com.titfitness.social.profile.ProfileAccess;
import com.titfitness.social.profile.UserCards;
import com.titfitness.user.PrivacySettings;
import com.titfitness.user.User;
import com.titfitness.user.UserService;
import com.titfitness.user.UserStats;
import com.titfitness.user.UserStatsUpdater;

import lombok.RequiredArgsConstructor;

/**
 * Follow, unfollow and the follow lists.
 *
 * <p>Counters stay right under concurrent requests without transactions: a follow is an insert guarded by the
 * unique index on (followerId, followeeId), and the counters only move when the insert (or the delete) really
 * happened. Two identical requests at the same time therefore count once.
 */
@Service
@RequiredArgsConstructor
public class FollowService {

     private final MongoTemplate mongoTemplate;
     private final UserService userService;
     private final UserStatsUpdater stats;
     private final UserCards userCards;
     private final Clock clock;
     private final Blocks blocks;
     private final ApplicationEventPublisher events;

     /** The viewer's follow of another user, or {@code null}. */
     public Follow find(String followerId, String followeeId) {
          if (followerId == null || followeeId == null) {
               return null;
          }
          return mongoTemplate.findOne(pair(followerId, followeeId), Follow.class);
     }

     public boolean isFollowing(String followerId, String followeeId) {
          Follow follow = find(followerId, followeeId);
          return follow != null && follow.getStatus() == FollowStatus.ACTIVE;
     }

     /** Follows, or sends a request when the account is private. Following again changes nothing. */
     public FollowResult follow(String viewerId, String targetId) {
          if (viewerId.equals(targetId)) {
               throw new IllegalArgumentException("You can't follow yourself");
          }
          User target = visibleUser(viewerId, targetId);
          if (blocks.blocked(viewerId, targetId)) {
               throw new IllegalArgumentException("Unblock this user before following them");
          }
          FollowStatus status = PrivacySettings.of(target).isPrivate() ? FollowStatus.PENDING : FollowStatus.ACTIVE;
          try {
               mongoTemplate.insert(new Follow(viewerId, targetId, status, Instant.now(clock)));
               if (status == FollowStatus.ACTIVE) {
                    countFollow(viewerId, targetId, 1);
               }
               events.publishEvent(new SocialEvents.Followed(viewerId, targetId, status == FollowStatus.PENDING));
          } catch (DuplicateKeyException alreadyFollowing) {
               // Idempotent: keep the existing follow (or request) as it is.
          }
          return result(find(viewerId, targetId), targetId);
     }

     /** Unfollows, or cancels a pending request. Answers NONE also when there was nothing to undo. */
     public FollowResult unfollow(String viewerId, String targetId) {
          visibleUser(viewerId, targetId);
          remove(viewerId, targetId);
          return result(null, targetId);
     }

     /** Removes someone from the caller's followers (or declines their request). */
     public void removeFollower(String userId, String followerId) {
          remove(followerId, userId);
     }

     /** Accepts a pending request of {@code requesterId}; 404 when there is none. */
     public void accept(String userId, String requesterId) {
          Follow accepted = mongoTemplate.findAndModify(
                    Query.query(Criteria.where("followerId").is(requesterId).and("followeeId").is(userId)
                              .and("status").is(FollowStatus.PENDING)),
                    new Update().set("status", FollowStatus.ACTIVE).set("createdAt", Instant.now(clock)),
                    Follow.class);
          if (accepted == null) {
               throw new ResourceNotFoundException("No follow request from " + requesterId);
          }
          countFollow(requesterId, userId, 1);
          events.publishEvent(new SocialEvents.FollowAccepted(requesterId, userId));
     }

     /** Declines a pending request (nothing happens when there is none). */
     public void decline(String userId, String requesterId) {
          mongoTemplate.remove(Query.query(Criteria.where("followerId").is(requesterId).and("followeeId").is(userId)
                    .and("status").is(FollowStatus.PENDING)), Follow.class);
     }

     /** Deletes the follow if it exists; counters move only for an ACTIVE follow that this call deleted. */
     public Follow remove(String followerId, String followeeId) {
          Follow removed = mongoTemplate.findAndRemove(pair(followerId, followeeId), Follow.class);
          if (removed != null && removed.getStatus() == FollowStatus.ACTIVE) {
               countFollow(followerId, followeeId, -1);
          }
          return removed;
     }

     /** Followers of {@code userId}, newest first; {@code q} filters by name. 403 when the lists are hidden. */
     public CursorPage<UserCard> followers(String viewerId, String userId, String cursor, int size, String q) {
          checkListsVisible(viewerId, userId);
          return list(Criteria.where("followeeId").is(userId).and("status").is(FollowStatus.ACTIVE), true, viewerId,
                    cursor, size, q);
     }

     /** Accounts {@code userId} follows, newest first. */
     public CursorPage<UserCard> following(String viewerId, String userId, String cursor, int size, String q) {
          checkListsVisible(viewerId, userId);
          return list(Criteria.where("followerId").is(userId).and("status").is(FollowStatus.ACTIVE), false, viewerId,
                    cursor, size, q);
     }

     /** Pending follow requests to {@code userId}, newest first. */
     public CursorPage<UserCard> requests(String userId, String cursor, int size) {
          return list(Criteria.where("followeeId").is(userId).and("status").is(FollowStatus.PENDING), true, userId,
                    cursor, size, null);
     }

     /** Ids of the accounts {@code userId} follows (ACTIVE), e.g. for the feed. */
     public List<String> followingIds(String userId) {
          Query query = Query.query(Criteria.where("followerId").is(userId).and("status").is(FollowStatus.ACTIVE));
          query.fields().include("followeeId");
          return mongoTemplate.find(query, Follow.class).stream().map(Follow::getFolloweeId).toList();
     }

     /** The user, or 404 when they do not exist or blocked the viewer (without telling which). */
     public User visibleUser(String viewerId, String userId) {
          User user = userService.getById(userId);
          if (blocks.blocked(userId, viewerId)) {
               throw new ResourceNotFoundException("User " + userId + " not found");
          }
          return user;
     }

     private void checkListsVisible(String viewerId, String userId) {
          User user = visibleUser(viewerId, userId);
          if (!ProfileAccess.of(viewerId, user, find(viewerId, userId)).followLists()) {
               throw new org.springframework.security.access.AccessDeniedException("This user's follow lists are hidden");
          }
     }

     /** @param otherIsFollower list the followers (true) or the followees (false) of the matched follows */
     private CursorPage<UserCard> list(Criteria filter, boolean otherIsFollower, String viewerId, String cursorValue,
               int size, String q) {
          Function<Follow, String> other = otherIsFollower ? Follow::getFollowerId : Follow::getFolloweeId;
          CursorPage.checkSize(size);
          Cursor cursor = Cursor.decode(cursorValue);
          List<Criteria> and = new ArrayList<>(List.of(filter));
          if (cursor != null) {
               and.add(cursor.after("createdAt"));
          }
          // Blocked accounts (either way) are left out of every list.
          java.util.Set<String> hidden = blocks.eitherWay(viewerId);
          if (!hidden.isEmpty()) {
               and.add(Criteria.where(otherIsFollower ? "followerId" : "followeeId").nin(hidden));
          }
          Criteria criteria = new Criteria().andOperator(and);
          List<Follow> follows = q == null || q.isBlank()
                    ? mongoTemplate.find(Query.query(criteria)
                              .with(Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("_id")))
                              .limit(size + 1), Follow.class)
                    : findByName(criteria, otherIsFollower, q.trim(), size + 1);
          return CursorPage.of(follows, size, Follow::getCreatedAt, Follow::getId,
                    page -> userCards.cards(viewerId, page.stream().map(other).toList()));
     }

     /**
      * Same list filtered by the other user's name: one aggregation that joins the users collection, so the name
      * filter and the page limit apply together.
      */
     private List<Follow> findByName(Criteria criteria, boolean otherIsFollower, String q, int limit) {
          String pattern = Pattern.quote(q);
          String otherField = otherIsFollower ? "$followerId" : "$followeeId";
          List<AggregationOperation> stages = new ArrayList<>();
          stages.add(Aggregation.match(criteria));
          stages.add(context -> new Document("$sort", new Document("createdAt", -1).append("_id", -1)));
          stages.add(context -> new Document("$lookup", new Document("from", "users")
                    .append("let", new Document("uid", new Document("$toObjectId", otherField)))
                    .append("pipeline", List.of(
                              new Document("$match", new Document("$expr", new Document("$eq", List.of("$_id", "$$uid")))),
                              new Document("$project", new Document("lastFirstName", 1).append("userName", 1))))
                    .append("as", "other")));
          stages.add(context -> new Document("$match", new Document("$or", List.of(
                    new Document("other.lastFirstName", new Document("$regex", pattern).append("$options", "i")),
                    new Document("other.userName", new Document("$regex", pattern).append("$options", "i"))))));
          stages.add(Aggregation.limit(limit));
          return mongoTemplate.aggregate(Aggregation.newAggregation(stages), Follow.class, Follow.class)
                    .getMappedResults();
     }

     private void countFollow(String followerId, String followeeId, int delta) {
          stats.add(followeeId, UserStatsUpdater.FOLLOWERS, delta);
          stats.add(followerId, UserStatsUpdater.FOLLOWING, delta);
     }

     private FollowResult result(Follow follow, String targetId) {
          return new FollowResult(FollowState.of(follow), UserStats.of(userService.getById(targetId)).getFollowers());
     }

     private static Query pair(String followerId, String followeeId) {
          return Query.query(Criteria.where("followerId").is(followerId).and("followeeId").is(followeeId));
     }
}
