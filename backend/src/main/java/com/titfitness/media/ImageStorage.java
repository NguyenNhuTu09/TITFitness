package com.titfitness.media;

import java.util.Map;

import org.springframework.web.multipart.MultipartFile;

public interface ImageStorage {
     public Map upload(MultipartFile file);
}
