package com.titfitness.user;

import java.util.List;

import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;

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
}
