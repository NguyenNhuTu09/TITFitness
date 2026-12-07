package com.titfitness.common.security;

import java.time.Instant;
import java.util.List;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import com.titfitness.user.User;

import lombok.RequiredArgsConstructor;

/** Issues signed, short-lived access tokens. Verification is done by the resource server config. */
@Service
@RequiredArgsConstructor
public class JwtService {

     public static final String ROLES_CLAIM = "roles";

     private final JwtEncoder jwtEncoder;
     private final JwtProperties properties;

     public String issueAccessToken(User user) {
          Instant now = Instant.now();
          JwtClaimsSet claims = JwtClaimsSet.builder()
                    .issuer(properties.issuer())
                    .issuedAt(now)
                    .expiresAt(now.plus(properties.accessTokenTtl()))
                    .subject(user.getId())
                    .claim("email", user.getEmail())
                    .claim(ROLES_CLAIM, List.of(user.getRole().authority()))
                    .build();
          JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
          return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
     }

     public long accessTokenTtlSeconds() {
          return properties.accessTokenTtl().toSeconds();
     }
}
