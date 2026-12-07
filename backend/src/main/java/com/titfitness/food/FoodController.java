package com.titfitness.food;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.common.security.CurrentUser;
import com.titfitness.food.dto.FoodRequest;
import com.titfitness.food.dto.FoodResponse;
import com.titfitness.food.dto.LikeResponse;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/foods")
@RequiredArgsConstructor
public class FoodController {

     private final FoodService foodService;

     @GetMapping
     public List<FoodResponse> findAll() {
          return foodService.findAll();
     }

     @GetMapping("/search")
     public List<FoodResponse> search(@RequestParam @NotBlank @Size(max = 100) String name) {
          return foodService.search(name);
     }

     @GetMapping("/{id}")
     public FoodResponse findById(@PathVariable String id) {
          return foodService.findById(id);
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

     /** Idempotent: liking twice keeps one like. */
     @PutMapping("/{id}/like")
     public LikeResponse like(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return foodService.setLiked(id, CurrentUser.from(jwt).id(), true);
     }

     @DeleteMapping("/{id}/like")
     public LikeResponse unlike(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return foodService.setLiked(id, CurrentUser.from(jwt).id(), false);
     }
}
