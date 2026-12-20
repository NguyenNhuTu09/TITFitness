package com.titfitness.social.privacy;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.titfitness.user.PrivacySettings;
import com.titfitness.user.User;
import com.titfitness.user.UserService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PrivacyService {

     private final UserService userService;
     private final MongoTemplate mongoTemplate;

     public PrivacySettings get(String userId) {
          return PrivacySettings.of(userService.getById(userId));
     }

     /** Replaces the settings. Making the account public again does not accept pending requests by itself. */
     public PrivacySettings replace(String userId, PrivacySettings settings) {
          userService.getById(userId);
          mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(userId)), new Update().set("privacy", settings),
                    User.class);
          return settings;
     }
}
