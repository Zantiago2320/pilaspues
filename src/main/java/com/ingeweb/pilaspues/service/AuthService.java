package com.ingeweb.pilaspues.service;

import com.ingeweb.pilaspues.dto.auth.AuthResponse;
import com.ingeweb.pilaspues.dto.auth.LoginRequest;
import com.ingeweb.pilaspues.dto.auth.RegisterRequest;
import com.ingeweb.pilaspues.dto.auth.RegisterResponse;
import com.ingeweb.pilaspues.entity.Role;
import com.ingeweb.pilaspues.entity.RoleName;
import com.ingeweb.pilaspues.entity.User;
import com.ingeweb.pilaspues.repository.RoleRepository;
import com.ingeweb.pilaspues.repository.UserRepository;
import com.ingeweb.pilaspues.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Ya existe una cuenta con ese correo electrónico");
        }

        Role userRole = roleRepository.findByName(RoleName.USER)
                .orElseThrow(() -> new UsernameNotFoundException("El rol USER no está configurado"));
        User user = new User(
                request.fullName().trim(),
                email,
                passwordEncoder.encode(request.password()),
                userRole,
                true
        );
        User savedUser = userRepository.save(user);
        return new RegisterResponse(savedUser.getFullName(), savedUser.getEmail(), savedUser.getRole().getName().name());
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.password())
        );
        User user = (User) authentication.getPrincipal();
        return new AuthResponse(
                jwtService.generateToken(user),
                user.getFullName(),
                user.getEmail(),
                user.getRole().getName().name()
        );
    }
}
