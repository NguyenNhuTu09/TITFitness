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

import com.titfitness.common.reaction.Reaction;
import com.titfitness.common.reaction.ReactionResponse;
import com.titfitness.common.security.CurrentUser;
import com.titfitness.common.web.PageParams;
import com.titfitness.common.web.PageResponse;
import com.titfitness.exercise.dto.ExerciseFacets;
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
      * {@code liked=true} / {@code saved=true} list what the caller liked or saved (needs a login).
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
               @RequestParam(defaultValue = "false") boolean liked,
               @RequestParam(defaultValue = "false") boolean saved,
               @RequestParam(required = false) String sort,
               @RequestParam(defaultValue = "0") int page,
               @RequestParam(defaultValue = PageParams.DEFAULT_SIZE) int size,
               @AuthenticationPrincipal Jwt jwt) {
          return exerciseService.find(
                    new ExerciseFilter(q, type, difficulty, minCalo, maxCalo, maxTime, author, liked, saved), sort,
                    PageParams.of(page, size), CurrentUser.idOrNull(jwt));
     }

     /**
      * How many exercises each filter chip would give (types, difficulties, calorie ranges), counting each group under
      * the other active filters. Takes the same filters as the list.
      */
     @GetMapping("/facets")
     public ExerciseFacets facets(
               @RequestParam(required = false) @Size(max = 100) String q,
               @RequestParam(required = false) String type,
               @RequestParam(required = false) String difficulty,
               @RequestParam(required = false) Integer minCalo,
               @RequestParam(required = false) Integer maxCalo,
               @RequestParam(required = false) Integer maxTime,
               @RequestParam(required = false) String author,
               @RequestParam(defaultValue = "false") boolean liked,
               @RequestParam(defaultValue = "false") boolean saved,
               @AuthenticationPrincipal Jwt jwt) {
          return exerciseService.facets(
                    new ExerciseFilter(q, type, difficulty, minCalo, maxCalo, maxTime, author, liked, saved),
                    CurrentUser.idOrNull(jwt));
     }

     @GetMapping("/{id}")
     public ExerciseResponse findById(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return exerciseService.findById(id, CurrentUser.idOrNull(jwt));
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

     /** Like / unlike / save / unsave: idempotent, answers the new counts and the caller's state. */
     @PutMapping("/{id}/like")
     public ReactionResponse like(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return exerciseService.react(id, Reaction.LIKE, CurrentUser.from(jwt).id(), true);
     }

     @DeleteMapping("/{id}/like")
     public ReactionResponse unlike(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return exerciseService.react(id, Reaction.LIKE, CurrentUser.from(jwt).id(), false);
     }

     @PutMapping("/{id}/save")
     public ReactionResponse save(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return exerciseService.react(id, Reaction.SAVE, CurrentUser.from(jwt).id(), true);
     }

     @DeleteMapping("/{id}/save")
     public ReactionResponse unsave(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return exerciseService.react(id, Reaction.SAVE, CurrentUser.from(jwt).id(), false);
     }
}
