package com.titfitness.common.reaction;

/** What a user can do to a catalog item; {@link #field} is the stored array of user ids. */
public enum Reaction {
     LIKE("likes"),
     SAVE("saves");

     private final String field;

     Reaction(String field) {
          this.field = field;
     }

     public String field() {
          return field;
     }
}
