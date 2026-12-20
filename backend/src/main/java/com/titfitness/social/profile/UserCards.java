package com.titfitness.social.profile;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Component;

import com.titfitness.social.dto.FollowState;
import com.titfitness.social.dto.UserCard;
import com.titfitness.social.follow.Follow;
import com.titfitness.social.follow.FollowStatus;
import com.titfitness.user.User;
import com.titfitness.user.UserRepository;
import com.titfitness.user.UserStats;

import lombok.RequiredArgsConstructor;

/** Builds {@link UserCard}s for a list of users with three queries in total, whatever the list size. */
@Component
@RequiredArgsConstructor
public class UserCards {

     private final UserRepository userRepository;
     private final MongoTemplate mongoTemplate;

     /** Cards in the order of {@code userIds}; ids of deleted accounts are skipped. */
     public List<UserCard> cards(String viewerId, List<String> userIds) {
          if (userIds.isEmpty()) {
               return List.of();
          }
          Map<String, User> users = new java.util.HashMap<>();
          userRepository.findAllById(userIds).forEach(user -> users.put(user.getId(), user));
          Map<String, Follow> viewerFollows = viewerId == null ? Map.of()
                    : mongoTemplate.find(Query.query(Criteria.where("followerId").is(viewerId)
                              .and("followeeId").in(userIds)), Follow.class).stream()
                              .collect(Collectors.toMap(Follow::getFolloweeId, Function.identity()));
          Set<String> followingViewer = viewerId == null ? Set.of()
                    : mongoTemplate.find(Query.query(Criteria.where("followeeId").is(viewerId)
                              .and("status").is(FollowStatus.ACTIVE).and("followerId").in(userIds)), Follow.class)
                              .stream().map(Follow::getFollowerId).collect(Collectors.toSet());
          List<UserCard> cards = new ArrayList<>();
          for (String id : userIds) {
               User user = users.get(id);
               if (user != null) {
                    cards.add(new UserCard(user.getId(), user.getUserName(), user.getLastFirstName(), user.getAvatar(),
                              user.getBio(), UserStats.of(user).getFollowers(), FollowState.of(viewerFollows.get(id)),
                              followingViewer.contains(id)));
               }
          }
          return cards.stream().filter(Objects::nonNull).toList();
     }
}
