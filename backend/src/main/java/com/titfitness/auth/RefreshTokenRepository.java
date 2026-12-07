package com.titfitness.auth;

import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface RefreshTokenRepository extends MongoRepository<RefreshToken, String> {

     Optional<RefreshToken> findByTokenHash(String tokenHash);
}
