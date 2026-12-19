package com.titfitness.common.config;

import java.util.List;

import org.bson.Document;
import org.springframework.data.mongodb.core.index.IndexDefinition;

/** Lets tests in other packages call the package-private planning methods of {@link MongoIndexInitializer}. */
public final class MongoIndexInitializerAccess {

     private MongoIndexInitializerAccess() {
     }

     public static String plan(IndexDefinition wanted, List<Document> existing) {
          return MongoIndexInitializer.plan(wanted, existing).action().name();
     }

     public static List<Document> undeclared(List<Document> existing, List<IndexDefinition> declared) {
          return MongoIndexInitializer.undeclared(existing, declared);
     }
}
