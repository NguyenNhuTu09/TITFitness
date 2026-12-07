package com.titfitness.media;

import java.io.IOException;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.titfitness.common.exception.ImageUploadException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CloudinaryImageStorage implements ImageStorage {

     private static final String FOLDER = "titfitness";

     private final Cloudinary cloudinary;

     @Override
     public StoredImage upload(MultipartFile file) {
          try {
               Map<?, ?> result = cloudinary.uploader().upload(file.getBytes(),
                         ObjectUtils.asMap("folder", FOLDER, "resource_type", "image"));
               return new StoredImage((String) result.get("secure_url"), (String) result.get("public_id"));
          } catch (IOException | RuntimeException e) {
               throw new ImageUploadException("Could not upload the image, please try again", e);
          }
     }
}
