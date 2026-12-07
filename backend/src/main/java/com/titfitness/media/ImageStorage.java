package com.titfitness.media;

import org.springframework.web.multipart.MultipartFile;

/** Abstraction over the image host, so it can be swapped or mocked in tests. */
public interface ImageStorage {

     StoredImage upload(MultipartFile file);

     record StoredImage(String url, String publicId) {
     }
}
