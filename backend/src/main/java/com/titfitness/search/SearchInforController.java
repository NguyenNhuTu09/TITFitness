package com.titfitness.search;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.food.Food;
import com.titfitness.food.FoodRepository;
import com.titfitness.food.FoodService;
import com.titfitness.user.UserService;


@RestController
@RequestMapping("/search")
public class SearchInforController {
    
    @Autowired
    private FoodService foodService;

    @Autowired
    private FoodRepository foodRepository;

    @Autowired
    private UserService userService;


    @GetMapping("/foods")
    public List<Food> searchFoods(@RequestParam String nameFood) {
        return foodRepository.findByNameFoodContainingIgnoreCase(nameFood);
    }
    
}
