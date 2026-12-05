package com.titfitness.auth;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.titfitness.user.User;

@Repository
public interface TokenRepository extends MongoRepository<AuthenticationToken, String> {
     AuthenticationToken findTokenByUser(User user); 
     AuthenticationToken findTokenByToken(String token);
}
