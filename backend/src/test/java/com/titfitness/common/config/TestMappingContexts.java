package com.titfitness.common.config;

import com.titfitness.auth.RefreshToken;
import com.titfitness.exercise.Exercise;
import com.titfitness.food.Food;
import com.titfitness.plan.DayPlan;
import com.titfitness.plan.Plan;
import com.titfitness.user.User;
import java.util.Set;
import org.springframework.data.mongodb.core.mapping.MongoMappingContext;

/** A mapping context over the app's real entity classes, configured like the application's. */
public final class TestMappingContexts {

     private TestMappingContexts() {
     }

     public static MongoMappingContext appEntities() {
          MongoMappingContext context = new MongoMappingContext();
          context.setInitialEntitySet(Set.of(User.class, Food.class, Exercise.class, Plan.class, DayPlan.class,
                    RefreshToken.class));
          context.setSimpleTypeHolder(new MongoConfig().mongoCustomConversions().getSimpleTypeHolder());
          context.afterPropertiesSet();
          return context;
     }
}
