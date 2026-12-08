package com.titfitness.seed;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.mongodb.client.result.DeleteResult;
import com.titfitness.auth.PasswordService;
import com.titfitness.user.User;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class DemoDataSeederTest {

     private final MongoTemplate mongoTemplate = mock(MongoTemplate.class);
     private final PasswordService passwordService = new PasswordService(new BCryptPasswordEncoder(4));
     private final DemoDataSeeder seeder = new DemoDataSeeder(mongoTemplate, passwordService);

     @Test
     void wipesEveryAppCollectionThenInsertsDemoDataWithBcryptPasswords() {
          when(mongoTemplate.remove(any(Query.class), any(Class.class))).thenReturn(DeleteResult.acknowledged(3));
          when(mongoTemplate.getCollectionName(any())).thenAnswer(call -> ((Class<?>) call.getArgument(0)).getSimpleName());

          DemoDataSeeder.Result result = seeder.reseed("Demo@12345");

          for (Class<?> type : DemoDataSeeder.WIPED_TYPES) {
               verify(mongoTemplate).remove(any(Query.class), eq(type));
          }
          assertThat(result.deleted()).hasSize(DemoDataSeeder.WIPED_TYPES.size()).allSatisfy((name, count) ->
                    assertThat(count).isEqualTo(3));
          assertThat(result.inserted()).containsKeys("User", "Food", "Exercise", "Plan", "DayPlan");
          assertThat(result.demoEmails()).contains("admin@titfitness.example");
          verify(mongoTemplate).insert(anyList(), eq(User.class));
     }

     @Test
     void storedPasswordIsABcryptHashOfTheDemoPassword() {
          String hash = passwordService.hash("Demo@12345");
          DemoDataFactory.DemoData data = new DemoDataFactory(hash, java.time.LocalDate.now()).create();

          assertThat(data.users()).allSatisfy(user ->
                    assertThat(passwordService.matches("Demo@12345", user.getPassword())).isTrue());
     }
}
