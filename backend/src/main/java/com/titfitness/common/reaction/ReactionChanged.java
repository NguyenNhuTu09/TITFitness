package com.titfitness.common.reaction;

/**
 * Published when a like or save really changed (setting the same state twice publishes nothing).
 *
 * @param itemType the {@link Reactable} class, e.g. {@code Food}
 * @param on       true when the reaction was added, false when it was removed
 */
public record ReactionChanged(Class<?> itemType, String itemId, String authorId, String userId, Reaction reaction,
          boolean on) {
}
