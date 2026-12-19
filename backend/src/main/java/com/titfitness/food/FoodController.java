package com.titfitness.food;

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
import com.titfitness.food.dto.FoodFacets;
import com.titfitness.food.dto.FoodFilter;
import com.titfitness.food.dto.FoodRequest;
import com.titfitness.food.dto.FoodResponse;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/foods")
@RequiredArgsConstructor
public class FoodController {

     private final FoodService foodService;

     /**
      * Foods, newest first by default. {@code q} searches whole words in the name, main ingredients and
      * description, ignoring case and Vietnamese accents ("pho" finds "Phở"); results are then ranked by
      * relevance unless {@code sort} says otherwise.
      *
      * {@code liked=true} / {@code saved=true} list what the caller liked or saved (needs a login).
      *
      * @param sort newest, oldest, popular, calories_asc, calories_desc, name or relevance
      */
     @GetMapping
     public PageResponse<FoodResponse> find(
               @RequestParam(required = false) @Size(max = 100) String q,
               @RequestParam(required = false) String type,
               @RequestParam(required = false) String country,
               @RequestParam(required = false) Integer minCalo,
               @RequestParam(required = false) Integer maxCalo,
               @RequestParam(required = false) String author,
               @RequestParam(defaultValue = "false") boolean liked,
               @RequestParam(defaultValue = "false") boolean saved,
               @RequestParam(required = false) String sort,
               @RequestParam(defaultValue = "0") int page,
               @RequestParam(defaultValue = PageParams.DEFAULT_SIZE) int size,
               @AuthenticationPrincipal Jwt jwt) {
          return foodService.find(new FoodFilter(q, type, country, minCalo, maxCalo, author, liked, saved), sort,
                    PageParams.of(page, size), CurrentUser.idOrNull(jwt));
     }

     /**
      * How many foods each filter chip would give (types, countries, calorie ranges), counting each group under the
      * other active filters. Takes the same filters as the list.
      */
     @GetMapping("/facets")
     public FoodFacets facets(
               @RequestParam(required = false) @Size(max = 100) String q,
               @RequestParam(required = false) String type,
               @RequestParam(required = false) String country,
               @RequestParam(required = false) Integer minCalo,
               @RequestParam(required = false) Integer maxCalo,
               @RequestParam(required = false) String author,
               @RequestParam(defaultValue = "false") boolean liked,
               @RequestParam(defaultValue = "false") boolean saved,
               @AuthenticationPrincipal Jwt jwt) {
          return foodService.facets(new FoodFilter(q, type, country, minCalo, maxCalo, author, liked, saved),
                    CurrentUser.idOrNull(jwt));
     }

     @GetMapping("/{id}")
     public FoodResponse findById(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return foodService.findById(id, CurrentUser.idOrNull(jwt));
     }

     @PostMapping
     @ResponseStatus(HttpStatus.CREATED)
     public FoodResponse create(@Valid @RequestBody FoodRequest request, @AuthenticationPrincipal Jwt jwt) {
          return foodService.create(request, CurrentUser.from(jwt));
     }

     @PutMapping("/{id}")
     public FoodResponse update(@PathVariable String id, @Valid @RequestBody FoodRequest request,
               @AuthenticationPrincipal Jwt jwt) {
          return foodService.update(id, request, CurrentUser.from(jwt));
     }

     @DeleteMapping("/{id}")
     @ResponseStatus(HttpStatus.NO_CONTENT)
     public void delete(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          foodService.delete(id, CurrentUser.from(jwt));
     }

     /** Like / unlike / save / unsave: idempotent, answers the new counts and the caller's state. */
     @PutMapping("/{id}/like")
     public ReactionResponse like(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return foodService.react(id, Reaction.LIKE, CurrentUser.from(jwt).id(), true);
     }

     @DeleteMapping("/{id}/like")
     public ReactionResponse unlike(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return foodService.react(id, Reaction.LIKE, CurrentUser.from(jwt).id(), false);
     }

     @PutMapping("/{id}/save")
     public ReactionResponse save(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return foodService.react(id, Reaction.SAVE, CurrentUser.from(jwt).id(), true);
     }

     @DeleteMapping("/{id}/save")
     public ReactionResponse unsave(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return foodService.react(id, Reaction.SAVE, CurrentUser.from(jwt).id(), false);
     }
}
