package com.titfitness;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class TitFitnessApplication {

	public static void main(String[] args) {
		SpringApplication.run(TitFitnessApplication.class, args);
	}

}
