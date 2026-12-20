package com.titfitness.social.profile;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import com.titfitness.social.block.Blocks;
import com.titfitness.social.dto.UserCard;
import com.titfitness.social.follow.Follow;
import com.titfitness.user.User;
import com.titfitness.user.UserService;

import lombok.RequiredArgsConstructor;

/** "Gợi ý theo dõi": accounts not followed yet, with the viewer's goal first, then by number of followers. */
@Service
@RequiredArgsConstructor
public class SuggestionService {

     public static final int MAX_SIZE = 20;

     private final MongoTemplate mongoTemplate;
     private final UserService userService;
     private final UserCards userCards;
     private final Blocks blocks;

     public List<UserCard> suggestions(String viewerId, int size) {
          if (size < 1 || size > MAX_SIZE) {
               throw new IllegalArgumentException("size must be between 1 and " + MAX_SIZE);
          }
          User viewer = userService.getById(viewerId);
          Set<String> excluded = new HashSet<>(excludedIds(viewerId));
          excluded.add(viewerId);
          excluded.addAll(blocks.eitherWay(viewerId));

          List<String> ids = new ArrayList<>();
          var goal = viewer.getBody() == null ? null : viewer.getBody().getGoal();
          if (goal != null) {
               ids.addAll(find(Criteria.where("body.goal").is(goal), excluded, size));
          }
          if (ids.size() < size) {
               excluded.addAll(ids);
               Criteria others = goal == null ? new Criteria() : Criteria.where("body.goal").ne(goal);
               ids.addAll(find(others, excluded, size - ids.size()));
          }
          return userCards.cards(viewerId, ids);
     }

     private List<String> find(Criteria criteria, Set<String> excluded, int limit) {
          Query query = Query.query(new Criteria().andOperator(criteria, Criteria.where("_id").nin(excluded)))
                    .with(Sort.by(Sort.Order.desc("stats.followers"), Sort.Order.desc("createdAt")))
                    .limit(limit);
          query.fields().include("_id");
          return mongoTemplate.find(query, User.class).stream().map(User::getId).toList();
     }

     /** Everyone the viewer follows or asked to follow. */
     private List<String> excludedIds(String viewerId) {
          Query query = Query.query(Criteria.where("followerId").is(viewerId));
          query.fields().include("followeeId");
          return mongoTemplate.find(query, Follow.class).stream().map(Follow::getFolloweeId).toList();
     }
}
