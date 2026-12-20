package com.titfitness.common.reaction;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.user.UserStatsUpdater;

import lombok.RequiredArgsConstructor;

/**
 * Likes and saves for any {@link Reactable} collection, each in one atomic update ($addToSet / $pull), so two
 * users reacting at the same time never overwrite each other. Setting the same state twice changes nothing.
 *
 * <p>The update only matches when the state really changes (e.g. {@code likes: {$ne: userId}} to like), so the
 * caller knows whether it did; only then does the author's likesReceived counter move.
 */
@Service
@RequiredArgsConstructor
public class ReactionService {

     private final MongoTemplate mongoTemplate;
     private final UserStatsUpdater stats;
     private final ApplicationEventPublisher events;

     public <T extends Reactable> ReactionResponse set(Class<T> type, String itemId, Reaction reaction, String userId,
               boolean on) {
          Criteria criteria = Criteria.where("_id").is(itemId);
          criteria = on ? criteria.and(reaction.field()).ne(userId) : criteria.and(reaction.field()).is(userId);
          Update update = on ? new Update().addToSet(reaction.field(), userId) : new Update().pull(reaction.field(), userId);
          T changed = mongoTemplate.findAndModify(Query.query(criteria), update,
                    FindAndModifyOptions.options().returnNew(true), type);
          T item = changed != null ? changed : mongoTemplate.findById(itemId, type);
          if (item == null) {
               throw new ResourceNotFoundException(type.getSimpleName() + " " + itemId + " not found");
          }
          if (changed != null) {
               if (reaction == Reaction.LIKE) {
                    stats.add(item.getUserId(), UserStatsUpdater.LIKES_RECEIVED, on ? 1 : -1);
               }
               events.publishEvent(new ReactionChanged(type, itemId, item.getUserId(), userId, reaction, on));
          }
          return ReactionResponse.of(item, userId);
     }

     /** Condition for "items this user liked / saved", for list filters. */
     public static Criteria by(Reaction reaction, String userId) {
          return Criteria.where(reaction.field()).is(userId);
     }
}
