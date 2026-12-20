package com.titfitness.social.visibility;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Component;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.social.block.Blocks;
import com.titfitness.social.follow.FollowService;
import com.titfitness.user.PrivacySettings;
import com.titfitness.user.User;
import com.titfitness.user.UserRepository;

import lombok.RequiredArgsConstructor;

/**
 * The one place that decides who may see a food, exercise or plan. Every content query goes through it:
 * {@link #canView} for one item, {@link #library} and {@link #ofAuthor} for the conditions of a list.
 *
 * <ul>
 *   <li>The author sees everything of their own.</li>
 *   <li>PUBLIC: everyone. FOLLOWERS: the author's followers (ACTIVE), on the author's profile and in the feed,
 *       never in the library. PRIVATE: only the author.</li>
 *   <li>Documents from before visibility existed have none: foods and exercises count as PUBLIC, plans as PRIVATE
 *       (what they were before), so no migration is needed.</li>
 *   <li>A private account lists nothing on its profile to non-followers.</li>
 *   <li>Someone who blocked the viewer shows the viewer nothing.</li>
 * </ul>
 */
@Component
@RequiredArgsConstructor
public class VisibilityPolicy {

     public static final String FIELD = "visibility";

     private final FollowService followService;
     private final UserRepository userRepository;
     private final Blocks blocks;

     /** Pure rule, for one item: author, follower or anyone else, against the item's visibility. */
     public static boolean allows(boolean author, boolean follower, Visibility visibility) {
          if (author) {
               return true;
          }
          return switch (visibility) {
               case PUBLIC -> true;
               case FOLLOWERS -> follower;
               case PRIVATE -> false;
          };
     }

     /** @param visibility the stored value; {@code null} means {@code missingAs} */
     public boolean canView(String viewerId, String ownerId, Visibility visibility, Visibility missingAs) {
          Visibility effective = visibility == null ? missingAs : visibility;
          boolean author = viewerId != null && viewerId.equals(ownerId);
          if (!author && blocks.blocked(ownerId, viewerId)) {
               return false;
          }
          return allows(author, !author && effective == Visibility.FOLLOWERS && followService.isFollowing(viewerId, ownerId),
                    effective);
     }

     /**
      * Library lists (no author filter): PUBLIC items of everyone plus all of the viewer's own, minus the items of
      * users who blocked the viewer.
      */
     public Criteria library(String viewerId, String authorField, Visibility missingAs) {
          Criteria open = in(EnumSet.of(Visibility.PUBLIC), missingAs);
          if (viewerId == null) {
               return open;
          }
          List<String> blockers = blocks.blockersOf(viewerId);
          if (!blockers.isEmpty()) {
               open = new Criteria().andOperator(open, Criteria.where(authorField).nin(blockers));
          }
          return new Criteria().orOperator(open, Criteria.where(authorField).is(viewerId));
     }

     /** What the viewer may see of one author's items, e.g. on the author's profile. */
     public Criteria ofAuthor(String viewerId, String authorField, String authorId, Visibility missingAs) {
          Criteria byAuthor = Criteria.where(authorField).is(authorId);
          if (authorId.equals(viewerId)) {
               return byAuthor;
          }
          boolean follower = followService.isFollowing(viewerId, authorId);
          User author = userRepository.findById(authorId).orElse(null);
          if (author != null && PrivacySettings.of(author).isPrivate() && !follower
                    || blocks.blocked(authorId, viewerId)) {
               return Criteria.where("_id").exists(false); // matches nothing
          }
          Set<Visibility> allowed = follower ? EnumSet.of(Visibility.PUBLIC, Visibility.FOLLOWERS)
                    : EnumSet.of(Visibility.PUBLIC);
          return new Criteria().andOperator(byAuthor, in(allowed, missingAs));
     }

     /** Items of the given authors that their followers may see (PUBLIC and FOLLOWERS), e.g. for the feed. */
     public static Criteria forFollowers(String authorField, List<String> followedIds, Visibility missingAs) {
          return new Criteria().andOperator(Criteria.where(authorField).in(followedIds),
                    in(EnumSet.of(Visibility.PUBLIC, Visibility.FOLLOWERS), missingAs));
     }

     /** {@code visibility in allowed}, also matching documents without the field when {@code missingAs} is allowed. */
     public static Criteria in(Set<Visibility> allowed, Visibility missingAs) {
          List<Object> values = new ArrayList<>(allowed.stream().map(Enum::name).toList());
          if (allowed.contains(missingAs)) {
               values.add(null); // $in with null also matches a missing field
          }
          return Criteria.where(FIELD).in(values);
     }
}
