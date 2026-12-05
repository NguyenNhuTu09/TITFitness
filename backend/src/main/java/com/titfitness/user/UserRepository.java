package com.titfitness.user;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;



@Repository
public interface UserRepository extends MongoRepository<User, String> {

     User findByEmail(String email);
     
     User findUserByEmail(String email);

     User findUserById(String theId);

     User deleteUserById(String theId);
} 
