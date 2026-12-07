package com.titfitness.user;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.user.dto.PublicUserResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserService {

     private final UserRepository userRepository;

     public User getById(String id) {
          return userRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("User " + id + " not found"));
     }

     public List<User> findAll() {
          return userRepository.findAll();
     }

     /** Public profiles for many users in ONE query, keyed by user id (avoids N+1 lookups in lists). */
     public Map<String, PublicUserResponse> publicProfiles(Collection<String> userIds) {
          Set<String> ids = userIds.stream().filter(Objects::nonNull).collect(Collectors.toSet());
          if (ids.isEmpty()) {
               return Map.of();
          }
          Map<String, PublicUserResponse> profiles = new HashMap<>();
          userRepository.findAllById(ids).forEach(user -> profiles.put(user.getId(), PublicUserResponse.from(user)));
          return profiles;
     }
}
