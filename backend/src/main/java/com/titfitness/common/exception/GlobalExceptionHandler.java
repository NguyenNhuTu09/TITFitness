package com.titfitness.common.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Single place that turns exceptions into RFC 9457 {@code application/problem+json} responses.
 * Spring MVC's own exceptions (bad JSON, wrong method, missing parameter...) are handled by the
 * {@link ResponseEntityExceptionHandler} base class with the same format.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

     private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

     /** 400 with one message per invalid field, e.g. {"errors": {"email": "must be a well-formed email address"}}. */
     @Override
     protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
               HttpHeaders headers, HttpStatusCode status, WebRequest request) {
          Map<String, String> errors = new LinkedHashMap<>();
          ex.getBindingResult().getFieldErrors()
                    .forEach(error -> errors.putIfAbsent(error.getField(), error.getDefaultMessage()));

          ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, "One or more fields are invalid");
          problem.setTitle("Validation failed");
          problem.setProperty("errors", errors);
          return handleExceptionInternal(ex, problem, headers, status, request);
     }

     @ExceptionHandler(ResourceNotFoundException.class)
     ProblemDetail handleNotFound(ResourceNotFoundException ex) {
          return problem(HttpStatus.NOT_FOUND, "Resource not found", ex.getMessage());
     }

     @ExceptionHandler(ConflictException.class)
     ProblemDetail handleConflict(ConflictException ex) {
          return problem(HttpStatus.CONFLICT, "Conflict", ex.getMessage());
     }

     /** A unique index caught a duplicate that slipped past the service check (e.g. two concurrent sign-ups). */
     @ExceptionHandler(DuplicateKeyException.class)
     ProblemDetail handleDuplicateKey(DuplicateKeyException ex) {
          return problem(HttpStatus.CONFLICT, "Conflict", "A resource with the same unique value already exists");
     }

     @ExceptionHandler(IllegalArgumentException.class)
     ProblemDetail handleBadRequest(IllegalArgumentException ex) {
          return problem(HttpStatus.BAD_REQUEST, "Bad request", ex.getMessage());
     }

     @ExceptionHandler(ImageUploadException.class)
     ProblemDetail handleImageUpload(ImageUploadException ex) {
          log.warn("Image upload failed", ex);
          return problem(HttpStatus.BAD_GATEWAY, "Image upload failed", ex.getMessage());
     }

     @ExceptionHandler(AuthenticationException.class)
     ProblemDetail handleAuthentication(AuthenticationException ex) {
          return problem(HttpStatus.UNAUTHORIZED, "Authentication failed", ex.getMessage());
     }

     @ExceptionHandler(AccessDeniedException.class)
     ProblemDetail handleAccessDenied(AccessDeniedException ex) {
          return problem(HttpStatus.FORBIDDEN, "Forbidden", ex.getMessage());
     }

     /** Anything unexpected: log the details, but never leak them to the client. */
     @ExceptionHandler(Exception.class)
     ProblemDetail handleUnexpected(Exception ex) {
          log.error("Unhandled exception", ex);
          return problem(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error", "An unexpected error occurred");
     }

     private static ProblemDetail problem(HttpStatus status, String title, String detail) {
          ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
          problem.setTitle(title);
          return problem;
     }
}
