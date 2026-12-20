package com.titfitness.social;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.social.visibility.VisibilityPolicy;

class VisibilityPolicyTest {

     @ParameterizedTest(name = "{0} viewer, {1} -> {2}")
     @CsvSource({
               "AUTHOR,   PUBLIC,    true",
               "AUTHOR,   FOLLOWERS, true",
               "AUTHOR,   PRIVATE,   true",
               "FOLLOWER, PUBLIC,    true",
               "FOLLOWER, FOLLOWERS, true",
               "FOLLOWER, PRIVATE,   false",
               "STRANGER, PUBLIC,    true",
               "STRANGER, FOLLOWERS, false",
               "STRANGER, PRIVATE,   false" })
     void allNineCombinations(String viewer, Visibility visibility, boolean allowed) {
          assertThat(VisibilityPolicy.allows("AUTHOR".equals(viewer), "FOLLOWER".equals(viewer), visibility))
                    .isEqualTo(allowed);
     }
}
