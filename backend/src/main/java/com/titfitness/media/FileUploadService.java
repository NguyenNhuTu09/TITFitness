package com.titfitness.media;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

import com.cloudinary.Cloudinary;

@Service
public class FileUploadService implements ImageStorage {
     
     @Autowired 
     private Cloudinary cloudinary;
     
     @Override
     public Map<String, Object> upload(MultipartFile file){

          try{
               Map<String, Object> data = this.cloudinary.uploader().upload(file.getBytes(), Map.of());
               return data;
          }catch(IOException e){
               throw new RuntimeException("Tải ảnh lên Cloudinary thất bại");
          }
     }
}
