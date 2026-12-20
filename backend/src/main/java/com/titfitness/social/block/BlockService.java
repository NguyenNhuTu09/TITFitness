package com.titfitness.social.block;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import com.titfitness.common.web.Cursor;
import com.titfitness.common.web.CursorPage;
import com.titfitness.social.dto.UserCard;
import com.titfitness.social.follow.FollowService;
import com.titfitness.social.profile.UserCards;
import com.titfitness.user.UserService;

import lombok.RequiredArgsConstructor;

/** Block, unblock and the list of blocked accounts. */
@Service
@RequiredArgsConstructor
public class BlockService {

     private final MongoTemplate mongoTemplate;
     private final UserService userService;
     private final FollowService followService;
     private final UserCards userCards;
     private final Clock clock;

     /** Blocks (idempotent) and removes the follows in both directions, pending requests included. */
     public void block(String userId, String targetId) {
          if (userId.equals(targetId)) {
               throw new IllegalArgumentException("You can't block yourself");
          }
          userService.getById(targetId);
          try {
               mongoTemplate.insert(new Block(userId, targetId, Instant.now(clock)));
          } catch (DuplicateKeyException alreadyBlocked) {
               // idempotent
          }
          followService.remove(userId, targetId);
          followService.remove(targetId, userId);
     }

     public void unblock(String userId, String targetId) {
          mongoTemplate.remove(Query.query(Criteria.where("blockerId").is(userId).and("blockedId").is(targetId)),
                    Block.class);
     }

     /** Accounts the user blocked, newest first. */
     public CursorPage<UserCard> blocked(String userId, String cursorValue, int size) {
          CursorPage.checkSize(size);
          Cursor cursor = Cursor.decode(cursorValue);
          Criteria criteria = Criteria.where("blockerId").is(userId);
          if (cursor != null) {
               criteria = new Criteria().andOperator(criteria, cursor.after("createdAt"));
          }
          List<Block> blocks = mongoTemplate.find(Query.query(criteria)
                    .with(Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("_id"))).limit(size + 1), Block.class);
          return CursorPage.of(blocks, size, Block::getCreatedAt, Block::getId,
                    page -> userCards.cards(userId, page.stream().map(Block::getBlockedId).toList()));
     }
}
