package com.titfitness.common.reaction;

import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;

import lombok.RequiredArgsConstructor;

/**
 * Likes and saves for any {@link Reactable} collection, each in one atomic update ($addToSet / $pull), so two
 * users reacting at the same time never overwrite each other. Setting the same state twice changes nothing.
 */
@Service
@RequiredArgsConstructor
public class ReactionService {

     private final MongoTemplate mongoTemplate;

     public <T extends Reactable> ReactionResponse set(Class<T> type, String itemId, Reaction reaction, String userId,
               boolean on) {
          Update update = on ? new Update().addToSet(reaction.field(), userId) : new Update().pull(reaction.field(), userId);
          T item = mongoTemplate.findAndModify(
                    Query.query(Criteria.where("_id").is(itemId)),
                    update,
                    FindAndModifyOptions.options().returnNew(true),
                    type);
          if (item == null) {
               throw new ResourceNotFoundException(type.getSimpleName() + " " + itemId + " not found");
          }
          return ReactionResponse.of(item, userId);
     }

     /** Condition for "items this user liked / saved", for list filters. */
     public static Criteria by(Reaction reaction, String userId) {
          return Criteria.where(reaction.field()).is(userId);
     }
}
