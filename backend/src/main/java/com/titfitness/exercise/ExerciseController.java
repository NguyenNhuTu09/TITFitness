package com.titfitness.exercise;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.common.security.CurrentUser;
import com.titfitness.common.web.PageParams;
import com.titfitness.common.web.PageResponse;
import com.titfitness.exercise.dto.ExerciseFilter;
import com.titfitness.exercise.dto.ExerciseRequest;
import com.titfitness.exercise.dto.ExerciseResponse;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/exercises")
@RequiredArgsConstructor
public class ExerciseController {

     private final ExerciseService exerciseService;

     /**
      * Exercises, newest first by default. {@code q} searches whole words in the name and description,
      * ignoring case and Vietnamese accents; results are then ranked by relevance unless {@code sort} says otherwise.
      *
      * @param sort newest, oldest, popular, calories_asc, calories_desc, name or relevance
      */
     @GetMapping
     public PageResponse<ExerciseResponse> find(
               @RequestParam(required = false) @Size(max = 100) String q,
               @RequestParam(required = false) String type,
               @RequestParam(required = false) String difficulty,
               @RequestParam(required = false) Integer minCalo,
               @RequestParam(required = false) Integer maxCalo,
               @RequestParam(required = false) Integer maxTime,
               @RequestParam(required = false) String author,
               @RequestParam(required = false) String sort,
               @RequestParam(defaultValue = "0") int page,
               @RequestParam(defaultValue = PageParams.DEFAULT_SIZE) int size) {
          return exerciseService.find(new ExerciseFilter(q, type, difficulty, minCalo, maxCalo, maxTime, author), sort,
                    PageParams.of(page, size));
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
