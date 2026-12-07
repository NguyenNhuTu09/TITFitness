package com.titfitness.user;

import java.util.Locale;

/**
 * Stored in MongoDB by name ("User", "Manager", "Admin"), so existing documents keep working.
 * In tokens and Spring Security the upper-case form is used (ROLE_ADMIN, ...).
 */
public enum Role {
     User,
     Manager,
     Admin;

     public String authority() {
          return name().toUpperCase(Locale.ROOT);
     }
}
