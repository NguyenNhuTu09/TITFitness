package com.titfitness.common.visibility;

/** Who may see a food, exercise or plan. */
public enum Visibility {
     /** Everyone, including the library. */
     PUBLIC,
     /** The author's followers (ACTIVE follows), on the author's profile and in their feed; never in the library. */
     FOLLOWERS,
     /** Only the author. */
     PRIVATE
}
