package com.titfitness.user;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;

import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.user.dto.ProfileUpdateRequest;
import com.titfitness.user.dto.PublicUserResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserService {

     private final UserRepository userRepository;
     private final MongoTemplate mongoTemplate;

     public User getById(String id) {
          return userRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("User " + id + " not found"));
     }

     /**
      * Accounts, newest first. {@code q} matches part of the name, user name or email, ignoring case; it is
      * quoted, so it can never act as a regular expression.
      */
     public Page<User> find(String q, Pageable pageable) {
          Criteria criteria = new Criteria();
          if (q != null && !q.isBlank()) {
               String pattern = Pattern.quote(q.trim());
               criteria.orOperator(
                         Criteria.where("lastFirstName").regex(pattern, "i"),
                         Criteria.where("userName").regex(pattern, "i"),
                         Criteria.where("email").regex(pattern, "i"));
          }
          long total = mongoTemplate.count(Query.query(criteria), User.class);
          Query query = Query.query(criteria)
                    .with(Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("_id")))
                    .with(pageable);
          return new PageImpl<>(mongoTemplate.find(query, User.class), pageable, total);
     }

     /** Changes only the fields present in the request; blank optional fields are cleared. */
     public User updateProfile(String userId, ProfileUpdateRequest request) {
          User user = getById(userId);
          if (request.lastFirstName() != null) {
               user.setLastFirstName(request.lastFirstName().trim());
          }
          if (request.userName() != null) {
               user.setUserName(request.userName().trim());
          }
          if (request.birthDate() != null) {
               user.setBirthDate(request.birthDate());
          }
          if (request.phone() != null) {
               user.setPhone(blankToNull(request.phone()));
          }
          if (request.gender() != null) {
               user.setGender(blankToNull(request.gender()));
          }
          if (request.address() != null) {
               user.setAddress(blankToNull(request.address()));
          }
          if (request.avatar() != null) {
               user.setAvatar(blankToNull(request.avatar()));
          }
          if (request.bio() != null) {
               user.setBio(blankToNull(request.bio()));
          }
          return userRepository.save(user);
     }

     private static String blankToNull(String value) {
          return value.isBlank() ? null : value.trim();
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
