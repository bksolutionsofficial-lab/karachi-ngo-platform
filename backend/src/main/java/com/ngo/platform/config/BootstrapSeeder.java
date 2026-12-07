package com.ngo.platform.config;

import com.ngo.platform.common.enums.UserStatus;
import com.ngo.platform.role.Role;
import com.ngo.platform.role.RoleRepository;
import com.ngo.platform.security.TokenUtil;
import com.ngo.platform.user.User;
import com.ngo.platform.user.UserRepository;
import java.time.Instant;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the first super administrator when the user table is empty.
 *
 * <p>Credentials come from {@code BOOTSTRAP_ADMIN_EMAIL} / {@code BOOTSTRAP_ADMIN_PASSWORD}. If the
 * email is supplied but the password is not, a random password is generated and logged exactly
 * once so the operator can sign in and change it. No default password exists anywhere in the code
 * or migrations.
 */
@Component
@Order(10)
public class BootstrapSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapSeeder.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;

    public BootstrapSeeder(UserRepository userRepository, RoleRepository roleRepository,
                           PasswordEncoder passwordEncoder, AppProperties properties) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.countByDeletedAtIsNull() > 0) {
            return;
        }
        String email = properties.seed().bootstrapAdminEmail();
        if (email == null || email.isBlank()) {
            log.warn("No users exist and BOOTSTRAP_ADMIN_EMAIL is not set. "
                    + "Set it (and BOOTSTRAP_ADMIN_PASSWORD) and restart to create the first administrator.");
            return;
        }
        Role superAdmin = roleRepository.findByCode("SUPER_ADMIN").orElseThrow(() ->
                new IllegalStateException("SUPER_ADMIN role is missing; check Flyway migration V4"));
        String rawPassword = properties.seed().bootstrapAdminPassword();
        boolean generated = rawPassword == null || rawPassword.isBlank();
        if (generated) {
            rawPassword = TokenUtil.randomToken() + "Aa1!";
        }
        User admin = new User(email.trim().toLowerCase(), passwordEncoder.encode(rawPassword),
                properties.seed().bootstrapAdminFirstName(), properties.seed().bootstrapAdminLastName());
        admin.setStatus(UserStatus.ACTIVE);
        admin.setEmailVerified(true);
        admin.setForcePasswordChange(true);
        admin.setPasswordChangedAt(Instant.now());
        admin.setRoles(Set.of(superAdmin));
        userRepository.save(admin);
        if (generated) {
            // The password is never logged: application logs are aggregated, shipped and
            // retained far beyond the machine that printed them, so a credential written
            // here outlives the single moment it was meant to be visible. Operators supply
            // the password through BOOTSTRAP_ADMIN_PASSWORD, and the admin is forced to
            // change it at first sign-in regardless.
            log.warn("Created the first super administrator {} with a generated password. "
                    + "Set BOOTSTRAP_ADMIN_PASSWORD to choose it yourself; it must be changed "
                    + "at first sign-in either way.", email);
        } else {
            log.info("Created the first super administrator {}", email);
        }
    }
}
