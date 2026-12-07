package com.titfitness.exercise;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.common.security.CurrentUser;
import com.titfitness.exercise.dto.ExerciseRequest;
import com.titfitness.exercise.dto.ExerciseResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/exercises")
@RequiredArgsConstructor
public class ExerciseController {

     private final ExerciseService exerciseService;

     @GetMapping
     public List<ExerciseResponse> findAll() {
          return exerciseService.findAll();
     }

     @GetMapping("/{id}")
     public ExerciseResponse findById(@PathVariable String id) {
          return exerciseService.findById(id);
     }

     @PostMapping
     @ResponseStatus(HttpStatus.CREATED)
     public ExerciseResponse create(@Valid @RequestBody ExerciseRequest request, @AuthenticationPrincipal Jwt jwt) {
          return exerciseService.create(request, CurrentUser.from(jwt));
     }

     @PutMapping("/{id}")
     public ExerciseResponse update(@PathVariable String id, @Valid @RequestBody ExerciseRequest request,
               @AuthenticationPrincipal Jwt jwt) {
          return exerciseService.update(id, request, CurrentUser.from(jwt));
     }

     @DeleteMapping("/{id}")
     @ResponseStatus(HttpStatus.NO_CONTENT)
     public void delete(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          exerciseService.delete(id, CurrentUser.from(jwt));
     }
}
