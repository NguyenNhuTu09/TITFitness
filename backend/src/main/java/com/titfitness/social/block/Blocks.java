package com.titfitness.social.block;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/** Read-only checks on blocks, used by every place that shows users or content. */
@Component
@RequiredArgsConstructor
public class Blocks {

     private final MongoTemplate mongoTemplate;

     /** {@code blockerId} blocked {@code blockedId}. */
     public boolean blocked(String blockerId, String blockedId) {
          if (blockerId == null || blockedId == null) {
               return false;
          }
          return mongoTemplate.exists(Query.query(Criteria.where("blockerId").is(blockerId).and("blockedId").is(blockedId)),
                    Block.class);
     }

     /** Either one blocked the other. */
     public boolean between(String a, String b) {
          return blocked(a, b) || blocked(b, a);
     }

     /** Users who blocked the viewer: their content and profiles are hidden from the viewer. */
     public List<String> blockersOf(String viewerId) {
          if (viewerId == null) {
               return List.of();
          }
          Query query = Query.query(Criteria.where("blockedId").is(viewerId));
          query.fields().include("blockerId");
          return mongoTemplate.find(query, Block.class).stream().map(Block::getBlockerId).toList();
     }

     /** Users the viewer blocked or who blocked the viewer, to leave out of lists and suggestions. */
     public Set<String> eitherWay(String viewerId) {
          Set<String> ids = new HashSet<>(blockersOf(viewerId));
          if (viewerId != null) {
               Query query = Query.query(Criteria.where("blockerId").is(viewerId));
               query.fields().include("blockedId");
               mongoTemplate.find(query, Block.class).forEach(block -> ids.add(block.getBlockedId()));
          }
          return ids;
     }
}
