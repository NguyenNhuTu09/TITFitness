package com.titfitness.common.exception;

/** The image storage provider (Cloudinary) failed. Mapped to 502 Bad Gateway. */
public class ImageUploadException extends RuntimeException {

     public ImageUploadException(String message, Throwable cause) {
          super(message, cause);
     }
}
