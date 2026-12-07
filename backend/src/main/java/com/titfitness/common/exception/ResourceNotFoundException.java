package com.titfitness.common.exception;

/** The requested resource does not exist. Mapped to 404. */
public class ResourceNotFoundException extends RuntimeException {

     public ResourceNotFoundException(String message) {
          super(message);
     }
}
