package com.peerup.backend.config;

import com.peerup.backend.auth.AuthService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, AuthService auth) throws Exception {
        // Authentication is carried only in an explicit Bearer header, never an ambient cookie.
        http.csrf(AbstractHttpConfigurer::disable)
            .cors(Customizer.withDefaults())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .logout(AbstractHttpConfigurer::disable)
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((request, response, error) -> response.sendError(401))
                .accessDeniedHandler((request, response, error) -> response.sendError(403)))
            .authorizeHttpRequests(routes -> routes
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/register", "/api/v1/auth/login",
                    "/api/v1/auth/forgot-password", "/api/v1/auth/reset-password",
                    "/api/v1/assistant/chat").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/chapters", "/api/v1/chapters/**",
                    "/api/v1/sections", "/api/v1/sections/**",
                    "/api/v1/books", "/api/v1/books/**",
                    "/api/v1/mentors/leaderboard", "/api/v1/mentors/*",
                    "/api/v1/mentors/*/slots").permitAll()
                .requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/info", "/public-pages/**").permitAll()
                .requestMatchers("/error").permitAll()
                .requestMatchers("/api/v1/admin/**").hasAnyAuthority("ROLE_ADMIN", "ROLE_SUPERADMIN")
                .requestMatchers("/api/v1/mentor/**")
                    .hasAnyAuthority("ROLE_MENTOR", "ROLE_TEACHER", "ROLE_SUPERADMIN")
                .requestMatchers("/api/v1/lesson-requests", "/api/v1/lesson-requests/**")
                    .hasAuthority("ROLE_STUDENT")
                .requestMatchers("/api/v1/slot-bookings", "/api/v1/slot-bookings/**",
                    "/api/v1/slot-waitlist", "/api/v1/slot-waitlist/**")
                    .hasAuthority("ROLE_STUDENT")
                .requestMatchers("/api/v1/goals", "/api/v1/goals/**").hasAuthority("ROLE_STUDENT")
                .requestMatchers(HttpMethod.PUT, "/api/v1/mentors/*/review").hasAuthority("ROLE_STUDENT")
                .requestMatchers("/api/v1/notifications", "/api/v1/notifications/**").authenticated()
                .requestMatchers("/api/v1/bookmarks", "/api/v1/bookmarks/**").authenticated()
                .requestMatchers("/api/v1/questions", "/api/v1/questions/**").hasAuthority("ROLE_STUDENT")
                .requestMatchers("/api/v1/auth/**").authenticated()
                .anyRequest().denyAll())
            .addFilterBefore(new BearerAuthFilter(auth), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
