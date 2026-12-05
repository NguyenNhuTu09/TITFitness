package com.titfitness.user;

import com.titfitness.auth.AuthenticationService;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;

import javax.xml.bind.DatatypeConverter;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.titfitness.common.MessageStrings;
import static com.titfitness.common.MessageStrings.USER_CREATED;
import com.titfitness.common.web.ResponseDto;
import com.titfitness.user.dto.SignInDto;
import com.titfitness.user.dto.SignInResponseDto;
import com.titfitness.user.dto.SignUpDto;
import com.titfitness.user.dto.UserCreatedDto;
import com.titfitness.auth.AuthenticationToken;
import com.titfitness.common.util.Helper;
import com.titfitness.common.web.ResponseStatus;
import com.titfitness.common.exception.AuthenticationFailException;
import com.titfitness.common.exception.DataNotExistException;

@Service
public class UserService {
     
     @Autowired
     UserRepository userRepository; 

     @Autowired
     AuthenticationService authenticationService;

     Logger logger = LoggerFactory.getLogger(UserService.class);

     public ResponseDto signUp(SignUpDto signUpDto) throws DataNotExistException{
          if(Helper.notNull(userRepository.findByEmail(signUpDto.getEmail()))){ 
               throw new DataNotExistException("User already exists");
          }
          String encryptedPassword = signUpDto.getPassword(); 

          try { 
               encryptedPassword = hashPassword(signUpDto.getPassword()); 
          }catch(NoSuchAlgorithmException e){     
               logger.error("hashing password failed {}", e.getMessage());
          }

          User user = new User(signUpDto.getLastFirstName(), 
                              signUpDto.getEmail(), 
                              encryptedPassword, 
                              signUpDto.getUserName(),
                              signUpDto.getDate(),
                              signUpDto.getPhone(),
                              signUpDto.getGender(),
                              signUpDto.getAddress(),
                              signUpDto.getAvatar(),
                              Role.User,
                              new Date(),
                              new Date()
                         ); 
          User createdUser;
          try{
               createdUser = userRepository.save(user); 
               System.out.println(createdUser);
               final AuthenticationToken authenticationToken = new AuthenticationToken(createdUser);  
               authenticationService.saveConfirmationToken(authenticationToken);
               return new ResponseDto(ResponseStatus.success.toString(), USER_CREATED);
          }catch(Exception e){
               throw new DataNotExistException(e.getMessage());
          }

     }

     public SignInResponseDto signIn(SignInDto signInDto) throws DataNotExistException{
          User user = userRepository.findByEmail(signInDto.getEmail());
          if(!Helper.notNull(user)){ 
               throw new AuthenticationFailException("User is not present");
          }
          try{
               if(!user.getPassword().equals(hashPassword(signInDto.getPassword()))){ 
                    throw new AuthenticationFailException(MessageStrings.WRONG_PASSWORD);
               }
          }catch(NoSuchAlgorithmException e){
               logger.error("hashing password failed {}", e);
               throw new DataNotExistException(e.getMessage());
          }

          AuthenticationToken token = authenticationService.getToken(user);

          if(!Helper.notNull(token)){
               throw new DataNotExistException("Token not present");
          }

          // System.out.println(user);

          return new SignInResponseDto("Success", token.getToken());
     }

     String hashPassword(String password) throws NoSuchAlgorithmException {
          MessageDigest md = MessageDigest.getInstance("MD5");
          md.update(password.getBytes());
          byte[] digest = md.digest();
          String myHash = DatatypeConverter.printHexBinary(digest).toUpperCase();
          return myHash;
     }

     public ResponseDto createUser(String token, UserCreatedDto userCreatedDto) throws DataNotExistException, AuthenticationFailException{
          User creatingUser = authenticationService.getUser(token);
          if(!canCrudUser(creatingUser.getRole())){
               throw new AuthenticationFailException(MessageStrings.USER_NOT_PERMITTED);
          }
          String encryptedPassword = userCreatedDto.getPassword();
          try{
               encryptedPassword = hashPassword(userCreatedDto.getPassword());
          }catch(NoSuchAlgorithmException e){
               logger.error("hashing password failed", e.getMessage());
          }

          User user = new User(userCreatedDto.getLastFirstName(), 
                              userCreatedDto.getEmail(), 
                              encryptedPassword, 
                              userCreatedDto.getUserName(),
                              userCreatedDto.getDate(),
                              userCreatedDto.getPhone(),
                              userCreatedDto.getGender(),
                              userCreatedDto.getAddress(),
                              userCreatedDto.getAvatar(),
                              userCreatedDto.getRole(),
                              userCreatedDto.getCreatedAt(),
                              userCreatedDto.getUpdatedAt()
                         );
          User createdUser;
          try{
               createdUser = userRepository.save(user);
               final AuthenticationToken authenticationToken = new AuthenticationToken(createdUser);
               authenticationService.saveConfirmationToken(authenticationToken);
               return new ResponseDto(ResponseStatus.success.toString(), USER_CREATED);
          }catch(Exception e){
               throw new DataNotExistException(e.getMessage());
          }

     }

     boolean canCrudUser(Role role){
          if(role == Role.Admin || role == Role.Manager){
               return true;
          }
          return false;
     }

     public User getSingleUser(String theId) throws DataNotExistException{
          User user = userRepository.findUserById(theId);
          if(!Helper.notNull(user)){ 
               throw new AuthenticationFailException("User issss not present");
          }
          return user;
     }

     // public User deleteSingleUser(String theId) throws DataNotExistException{

     // }


}
