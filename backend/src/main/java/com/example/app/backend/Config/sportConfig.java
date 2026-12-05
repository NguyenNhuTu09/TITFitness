package com.example.app.backend.Config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.cloudinary.Cloudinary;
import com.example.app.backend.DTO.response.DataResponse;

@Configuration
public class sportConfig {

     @Bean("dataResponse")
     public DataResponse dataResponse(){
          return new DataResponse();
     }

     @Bean
     public Cloudinary getCloudinary(@Value("${cloudinary.url}") String cloudinaryUrl){
          return new Cloudinary(cloudinaryUrl);
     }
}
