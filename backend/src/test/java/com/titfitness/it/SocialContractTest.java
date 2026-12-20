package com.titfitness.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.yaml.snakeyaml.Yaml;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.support.IntegrationTest;

/**
 * Compares docs/api/social-v1.yaml (the contract the frontend is built against) with the spec springdoc generates
 * from the code. For every operation of the phases delivered so far: the path and method exist, every query / path
 * parameter exists, the request body has every property of the contract, and the success response has every
 * required field, checked recursively. A backend that drifts from the contract fails the build.
 */
class SocialContractTest extends IntegrationTest {

     /** Raise when the backend PR of the next phase is delivered. */
     static final int DELIVERED_PHASE = 1;

     private static final Path CONTRACT = Path.of("..", "docs", "api", "social-v1.yaml");
     private static final String PREFIX = "/api/v1";
     private static final Set<String> METHODS = Set.of("get", "put", "post", "patch", "delete");

     private Map<String, Object> contract;
     private Map<String, Object> actual;
     private final List<String> problems = new ArrayList<>();

     @Test
     void deliveredPhasesMatchTheContract() throws Exception {
          contract = new Yaml().load(Files.readString(CONTRACT));
          actual = JsonPath.parse(mockMvc.perform(get("/v3/api-docs")).andReturn().getResponse().getContentAsString())
                    .json();

          int checked = 0;
          for (Map.Entry<String, Object> path : map(contract.get("paths")).entrySet()) {
               for (Map.Entry<String, Object> op : map(path.getValue()).entrySet()) {
                    Map<String, Object> operation = map(op.getValue());
                    if (!METHODS.contains(op.getKey()) || phase(operation) > DELIVERED_PHASE) {
                         continue;
                    }
                    checkOperation(path.getKey(), op.getKey(), operation);
                    checked++;
               }
          }
          assertThat(checked).as("operations checked").isPositive();
          assertThat(problems).as("differences between the contract and the backend").isEmpty();
     }

     private void checkOperation(String path, String method, Map<String, Object> expected) {
          String where = method.toUpperCase() + " " + path;
          Map<String, Object> actualPath = map(map(actual.get("paths")).get(PREFIX + path));
          Map<String, Object> got = actualPath == null ? null : map(actualPath.get(method));
          if (got == null) {
               problems.add(where + ": missing");
               return;
          }
          Set<String> params = new LinkedHashSet<>();
          for (Object p : list(got.get("parameters"))) {
               params.add((String) resolve(actual, map(p)).get("name"));
          }
          for (Object p : list(expected.get("parameters"))) {
               String name = (String) resolve(contract, map(p)).get("name");
               if (!params.contains(name)) {
                    problems.add(where + ": parameter '" + name + "' missing");
               }
          }

          Map<String, Object> expectedBody = jsonSchema(map(expected.get("requestBody")));
          if (expectedBody != null) {
               Map<String, Object> gotBody = jsonSchema(map(got.get("requestBody")));
               if (gotBody == null) {
                    problems.add(where + ": request body missing");
               } else {
                    Map<String, Object> props = properties(actual, gotBody);
                    for (String name : properties(contract, expectedBody).keySet()) {
                         if (!props.containsKey(name)) {
                              problems.add(where + ": request property '" + name + "' missing");
                         }
                    }
               }
          }

          for (Map.Entry<String, Object> response : map(expected.get("responses")).entrySet()) {
               if (!response.getKey().startsWith("2")) {
                    continue;
               }
               Map<String, Object> expectedSchema = jsonSchema(map(response.getValue()));
               Map<String, Object> gotResponse = map(map(got.get("responses")).get(response.getKey()));
               if (gotResponse == null) {
                    problems.add(where + ": response " + response.getKey() + " missing");
               } else if (expectedSchema != null) {
                    Map<String, Object> gotSchema = jsonSchema(gotResponse);
                    if (gotSchema == null) {
                         problems.add(where + ": response " + response.getKey() + " has no body");
                    } else {
                         compare(expectedSchema, gotSchema, where + " -> $", 0);
                    }
               }
          }
     }

     /** Every required field of the contract schema exists in the actual one, recursively. */
     private void compare(Map<String, Object> expected, Map<String, Object> got, String where, int depth) {
          if (depth > 8) {
               return;
          }
          expected = flatten(contract, expected);
          got = flatten(actual, got);
          if (isArray(expected)) {
               if (!isArray(got)) {
                    problems.add(where + ": should be an array");
               } else if (expected.get("items") != null && got.get("items") != null) {
                    compare(map(expected.get("items")), map(got.get("items")), where + "[]", depth + 1);
               }
               return;
          }
          Map<String, Object> expectedProps = map(expected.getOrDefault("properties", Map.of()));
          Map<String, Object> gotProps = map(got.getOrDefault("properties", Map.of()));
          for (Object name : list(expected.get("required"))) {
               Object gotProp = gotProps.get(name);
               if (gotProp == null) {
                    problems.add(where + "." + name + ": missing");
               } else if (expectedProps.get(name) != null) {
                    compare(map(expectedProps.get(name)), map(gotProp), where + "." + name, depth + 1);
               }
          }
     }

     /** Resolves $ref, merges allOf and takes the non-null branch of oneOf / anyOf. */
     private static Map<String, Object> flatten(Map<String, Object> spec, Map<String, Object> schema) {
          schema = resolve(spec, schema);
          for (String key : List.of("oneOf", "anyOf")) {
               if (schema.get(key) != null) {
                    for (Object branch : list(schema.get(key))) {
                         Map<String, Object> b = resolve(spec, map(branch));
                         if (!"null".equals(b.get("type"))) {
                              return flatten(spec, b);
                         }
                    }
               }
          }
          if (schema.get("allOf") != null) {
               Map<String, Object> merged = new LinkedHashMap<>();
               Map<String, Object> props = new LinkedHashMap<>();
               List<Object> required = new ArrayList<>();
               for (Object part : list(schema.get("allOf"))) {
                    Map<String, Object> p = flatten(spec, map(part));
                    props.putAll(map(p.getOrDefault("properties", Map.of())));
                    required.addAll(list(p.get("required")));
               }
               merged.put("type", "object");
               merged.put("properties", props);
               merged.put("required", required);
               return merged;
          }
          return schema;
     }

     private static Map<String, Object> properties(Map<String, Object> spec, Map<String, Object> schema) {
          return map(flatten(spec, schema).getOrDefault("properties", Map.of()));
     }

     private static boolean isArray(Map<String, Object> schema) {
          Object type = schema.get("type");
          return "array".equals(type) || type instanceof List<?> types && types.contains("array");
     }

     private static Map<String, Object> resolve(Map<String, Object> spec, Map<String, Object> node) {
          while (node != null && node.get("$ref") instanceof String ref) {
               Map<String, Object> target = spec;
               for (String part : ref.substring(2).split("/")) {
                    target = map(target.get(part));
               }
               node = target;
          }
          return node;
     }

     /** The JSON schema of a request body or response, whatever its media type. */
     private Map<String, Object> jsonSchema(Map<String, Object> bodyOrResponse) {
          if (bodyOrResponse == null) {
               return null;
          }
          if (bodyOrResponse.get("$ref") instanceof String) {
               bodyOrResponse = resolve(contract, bodyOrResponse);
          }
          Map<String, Object> content = map(bodyOrResponse.get("content"));
          if (content == null || content.isEmpty()) {
               return null;
          }
          for (Map.Entry<String, Object> media : content.entrySet()) {
               if (!media.getKey().contains("problem")) {
                    return map(map(media.getValue()).get("schema"));
               }
          }
          return null;
     }

     private static int phase(Map<String, Object> operation) {
          return operation.get("x-phase") instanceof Number n ? n.intValue() : Integer.MAX_VALUE;
     }

     @SuppressWarnings("unchecked")
     private static Map<String, Object> map(Object value) {
          return (Map<String, Object>) value;
     }

     private static List<?> list(Object value) {
          return value == null ? List.of() : (List<?>) value;
     }
}
