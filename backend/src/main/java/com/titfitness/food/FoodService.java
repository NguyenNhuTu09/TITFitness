package com.titfitness.food;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.titfitness.food.dto.FoodDTO;
import com.titfitness.common.exception.ResourceNotFoundException;


@Service
@Transactional
public class FoodService {
     
     @Autowired
     private FoodRepository foodRepository;

     public FoodService(){

     }
     public FoodService(FoodRepository thFoodRepository){
          foodRepository = thFoodRepository;
     }

     public static FoodDTO getDTOfromFood(Food food){
          FoodDTO foodDTO = new FoodDTO(food);
          return foodDTO;
     }

     public static Food getFoodfromDTO(FoodDTO foodDTO){
          Food foods = new Food(foodDTO);
          return foods;
     }

     public List<FoodDTO> listFoods(){
          List<Food> foods = foodRepository.findAll(); 
          List<FoodDTO> foodDTOs = new ArrayList<>(); 
          for(Food food: foods){
               FoodDTO foodDTO = getDTOfromFood(food);
               foodDTOs.add(foodDTO);
          }
          return foodDTOs;
     }

     public Food addFood(FoodDTO foodDTO){
          Food foods = getFoodfromDTO(foodDTO);
          foodRepository.save(foods);
          return foods;
     }

     public Food getSingleFood(String theId) throws ResourceNotFoundException{
          Food optionalFood = foodRepository.findFoodById(theId);
          if(optionalFood == null){
               throw new ResourceNotFoundException("Món ăn không tồn tại");
          }
          return optionalFood;
     }

     public void deleteFoodById(String theId) throws ResourceNotFoundException{
          Optional<Food> optionalFood = foodRepository.findById(theId);
          if(!optionalFood.isPresent()){
               throw new ResourceNotFoundException("Món ăn không tồn tại");
          }
          foodRepository.deleteById(theId);
     }

     // public void listFoodByRole(Role role){
     //      List<Food> foods = foodRepository.findAll();
     //      List<FoodDTO> foodSearch = new ArrayList<>(); 
     //      for(Food food: foods){
     //           FoodDTO foodDTO = getDTOfromFood(food);
     //           foodDTOs.add(foodDTO);
     //      }
     // }
     


}