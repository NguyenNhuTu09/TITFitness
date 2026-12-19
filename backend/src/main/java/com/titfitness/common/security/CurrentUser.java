package com.titfitness.common.security;

import java.util.List;
import java.util.Set;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.Jwt;

/** The authenticated caller, read from the verified access token. */
public record CurrentUser(String id, Set<String> roles) {

     public static CurrentUser from(Jwt jwt) {
          List<String> roles = jwt.getClaimAsStringList(JwtService.ROLES_CLAIM);
          return new CurrentUser(jwt.getSubject(), roles == null ? Set.of() : Set.copyOf(roles));
     }

     /** The caller's id on a route that also allows anonymous access; {@code null} when there is no token. */
     public static String idOrNull(Jwt jwt) {
          return jwt == null ? null : jwt.getSubject();
     }

     public boolean isAdmin() {
          return roles.contains("ADMIN");
     }

     /** Owners may change their own data; admins may change anything. Everyone else gets 403. */
     public void requireOwnerOrAdmin(String ownerId) {
          if (!isAdmin() && !id.equals(ownerId)) {
               throw new AccessDeniedException("You are not allowed to modify this resource");
          }
     }
}
