package com.project.cinetrack.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOriginPatterns(
                        "http://localhost:*",         // Vite (5173), Ionic serve (8100), qualquer porta dev
                        "http://127.0.0.1:*",         // Mesmo, mas via IP
                        "http://localhost",           // Capacitor Android
                        "https://localhost",          // Capacitor Android (algumas versões)
                        "capacitor://localhost",      // Capacitor iOS
                        "ionic://localhost"           // Ionic WebView
                )
                .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);
    }
}