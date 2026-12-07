package com.ngo.platform.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private final AppProperties properties;

    public OpenApiConfig(AppProperties properties) {
        this.properties = properties;
    }

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title(properties.name() + " API")
                        .version("1.0.0")
                        .description("""
                                REST API for the education NGO platform.

                                **Authentication** — obtain an access token from `POST /api/v1/auth/login`
                                (complete the 2FA challenge if the account requires it). Send it as
                                `Authorization: Bearer <token>`. The refresh token is an HttpOnly cookie
                                issued by the same endpoint; `POST /api/v1/auth/refresh` rotates it.

                                **Authorization** — every `/api/v1/admin/**` endpoint requires a specific
                                permission. Permissions are listed in docs/RBAC_MATRIX.md.

                                **Errors** — a stable envelope: `status`, `error` (machine code),
                                `message`, `fieldErrors`, `traceId`.
                                """)
                        .contact(new Contact().name("Karachi NGO Platform"))
                        .license(new License().name("MIT")))
                .servers(List.of(new Server().url(properties.apiUrl()).description("Configured API base URL")))
                .components(new Components().addSecuritySchemes("bearerAuth",
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Short-lived access token from /api/v1/auth/login")))
                .addSecurityItem(new SecurityRequirement().addList("bearerAuth"));
    }
}
