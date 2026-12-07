package com.titfitness.media;

import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import lombok.RequiredArgsConstructor;

/** Image upload for logged-in users. Size is capped by spring.servlet.multipart.max-file-size (413 above it). */
@RestController
@RequestMapping("/api/v1/media")
@RequiredArgsConstructor
public class MediaController {

     private static final Set<String> ALLOWED_TYPES = Set.of(
               MediaType.IMAGE_JPEG_VALUE, MediaType.IMAGE_PNG_VALUE, "image/webp");

     private final ImageStorage imageStorage;

     @PostMapping(path = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
     @ResponseStatus(HttpStatus.CREATED)
     public ImageStorage.StoredImage uploadImage(@RequestParam("image") MultipartFile image) {
          if (image.isEmpty()) {
               throw new IllegalArgumentException("The image file is empty");
          }
          if (image.getContentType() == null || !ALLOWED_TYPES.contains(image.getContentType())) {
               throw new IllegalArgumentException("Only JPEG, PNG and WebP images are allowed");
          }
          return imageStorage.upload(image);
     }
}
