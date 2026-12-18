package com.ingeweb.pilaspues;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import com.ingeweb.pilaspues.entity.Role;
import com.ingeweb.pilaspues.entity.RoleName;
import com.ingeweb.pilaspues.entity.User;
import com.ingeweb.pilaspues.repository.RoleRepository;
import com.ingeweb.pilaspues.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.security.SecureRandom;
import java.util.Base64;
import java.time.LocalDate;

@SpringBootTest
@AutoConfigureMockMvc
class PilaspuesApplicationTests {

	private static final String TEST_JWT_SECRET = createTestSecret();

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private RoleRepository roleRepository;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@BeforeEach
	void initializeDatabase() {
		jdbcTemplate.update("DELETE FROM reminders");
		jdbcTemplate.update("DELETE FROM tasks");
		jdbcTemplate.update("DELETE FROM categories");
		jdbcTemplate.update("DELETE FROM users");
		jdbcTemplate.update("DELETE FROM roles");
		jdbcTemplate.update("INSERT INTO roles (name, created_at, updated_at) VALUES ('USER', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP), ('ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)");
		jdbcTemplate.update("""
				INSERT INTO categories (name, color, built_in, owner_user_id, created_at, updated_at)
				VALUES ('Trabajo', '#4F46E5', TRUE, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
				       ('Vida General', '#16A34A', TRUE, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
				       ('Personal / Estudio', '#EA580C', TRUE, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
				""");
	}

	@DynamicPropertySource
	static void configureLocalTestEnvironment(DynamicPropertyRegistry registry) {
		registry.add("spring.datasource.url", () -> "jdbc:h2:mem:pilaspues_test;MODE=MySQL;DB_CLOSE_DELAY=-1");
		registry.add("spring.datasource.driver-class-name", () -> "org.h2.Driver");
		registry.add("spring.datasource.username", () -> "sa");
		registry.add("spring.datasource.password", () -> "");
		registry.add("spring.jpa.hibernate.ddl-auto", () -> "create-drop");
		registry.add("jwt.secret", () -> TEST_JWT_SECRET);
		registry.add("cors.allowed-origins", () -> "http://localhost:5173");
	}

	@Test
	void contextLoads() {
	}

	@Test
	void registrationAndLoginMatchTheApiContract() throws Exception {
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"fullName":"Cuenta de prueba","email":"prueba@example.com","password":"ClavePrueba123","role":"ADMIN"}
								"""))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isCreated())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.role").value("USER"))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.email").value("prueba@example.com"));

		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"fullName":"Duplicada","email":"prueba@example.com","password":"ClavePrueba123"}
								"""))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isBadRequest())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status").value(400))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.path").value("/api/auth/register"));

		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"email":"prueba@example.com","password":"ClavePrueba123"}
								"""))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.token").isNotEmpty())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.role").value("USER"));
	}

	@Test
	void categoriesArePrivateAndCannotBeDeletedWhileInUse() throws Exception {
		String ownerToken = registerAndLogin("owner@example.com");
		String otherToken = registerAndLogin("other@example.com");
		String created = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/categories")
						.header("Authorization", "Bearer " + ownerToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"name":"Privada","color":"#3388AA"}
								"""))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();
		long categoryId = objectMapper.readTree(created).get("id").asLong();

		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/categories")
						.header("Authorization", "Bearer " + otherToken))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[?(@.name == 'Privada')]").doesNotExist());

		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/categories/{id}", categoryId)
						.header("Authorization", "Bearer " + otherToken))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isNotFound())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status").value(404));

		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/tasks")
						.header("Authorization", "Bearer " + ownerToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"Tarea relacionada","status":"PENDIENTE","priority":"MEDIA","categoryId":%d}
								""".formatted(categoryId)))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isCreated());

		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/categories/{id}", categoryId)
						.header("Authorization", "Bearer " + ownerToken))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isConflict())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status").value(409));
	}

	@Test
	void taskExpirationAndAdminAuthorizationMatchTheContract() throws Exception {
		String userToken = registerAndLogin("user@example.com");
		long baseCategoryId = jdbcTemplate.queryForObject(
				"SELECT id FROM categories WHERE name = 'Trabajo'",
				Long.class
		);
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/tasks")
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"Vencida","status":"PENDIENTE","priority":"ALTA","dueDate":"%s","categoryId":%d}
								""".formatted(LocalDate.now().minusDays(1), baseCategoryId)))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isCreated())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status").value("COMPLETADO"))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.closureReason").value("TIME_EXPIRED"))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.completedAt").isNotEmpty());

		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/admin/stats")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isForbidden())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status").value(403));
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/admin/stats"))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isUnauthorized())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status").value(401))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.timestamp").exists())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.message").exists())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.path").value("/api/admin/stats"));

		Role adminRole = roleRepository.findByName(RoleName.ADMIN).orElseThrow();
		userRepository.save(new User(
				"Admin de prueba",
				"admin@example.com",
				passwordEncoder.encode("ClavePrueba123"),
				adminRole,
				true
		));
		String adminToken = registerAndLoginExisting("admin@example.com");
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/admin/stats")
						.header("Authorization", "Bearer " + adminToken))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.tasksByStatus").isArray())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.overdueTasks").value(0));
	}

	private String registerAndLogin(String email) throws Exception {
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"fullName":"Usuario de prueba","email":"%s","password":"ClavePrueba123"}
								""".formatted(email)))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isCreated());
		return registerAndLoginExisting(email);
	}

	private String registerAndLoginExisting(String email) throws Exception {
		String response = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"email":"%s","password":"ClavePrueba123"}
								""".formatted(email)))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
				.andReturn()
				.getResponse()
				.getContentAsString();
		JsonNode json = objectMapper.readTree(response);
		return json.get("token").asText();
	}

	private static String createTestSecret() {
		byte[] secret = new byte[32];
		new SecureRandom().nextBytes(secret);
		return Base64.getEncoder().encodeToString(secret);
	}

}
