package com.cms.contactmanagement;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class CmsIntegrationTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    private static String jwtToken;
    private static Long createdContactId;

    // ─── 1. Register ────────────────────────────────────────────
    @Test
    @Order(1)
    public void testRegister() {
        Map<String, Object> body = Map.of(
                "firstName", "Integration",
                "lastName", "Test",
                "email", "integration@example.com",
                "phone", "1234567890",
                "password", "password123"
        );

        ResponseEntity<String> res = restTemplate.postForEntity(
                "/api/auth/register", body, String.class);

        assertEquals(HttpStatus.CREATED, res.getStatusCode());
        assertNotNull(res.getBody());
        assertTrue(res.getBody().contains("integration@example.com"));
    }

    // ─── 2. Login ───────────────────────────────────────────────
    @Test
    @Order(2)
    public void testLogin() throws Exception {
        Map<String, Object> body = Map.of(
                "email", "integration@example.com",
                "password", "password123"
        );

        ResponseEntity<String> res = restTemplate.postForEntity(
                "/api/auth/login", body, String.class);

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertNotNull(res.getBody());

        JsonNode json = objectMapper.readTree(res.getBody());
        jwtToken = json.get("token").asText();
        assertNotNull(jwtToken);
        assertFalse(jwtToken.isBlank());
    }

    // ─── 3. Create Contact ──────────────────────────────────────
    @Test
    @Order(3)
    public void testCreateContact() throws Exception {
        Map<String, Object> body = Map.of(
                "firstName", "Alice",
                "lastName", "Smith",
                "title", "Engineer",
                "emailAddresses", List.of(
                        Map.of("email", "alice@example.com", "label", "WORK")
                ),
                "phoneNumbers", List.of(
                        Map.of("number", "9876543210", "label", "PERSONAL")
                )
        );

        HttpHeaders headers = authHeaders();
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        ResponseEntity<String> res = restTemplate.exchange(
                "/api/contacts", HttpMethod.POST, entity, String.class);

        assertEquals(HttpStatus.CREATED, res.getStatusCode());

        JsonNode json = objectMapper.readTree(res.getBody());
        createdContactId = json.get("id").asLong();
        assertEquals("Alice", json.get("firstName").asText());
        assertEquals("Smith", json.get("lastName").asText());
        assertTrue(createdContactId > 0);
    }

    // ─── 4. Get Contacts (list) ─────────────────────────────────
    @Test
    @Order(4)
    public void testGetContacts() throws Exception {
        HttpEntity<Void> entity = new HttpEntity<>(authHeaders());

        ResponseEntity<String> res = restTemplate.exchange(
                "/api/contacts?page=0&size=10", HttpMethod.GET, entity, String.class);

        assertEquals(HttpStatus.OK, res.getStatusCode());

        JsonNode json = objectMapper.readTree(res.getBody());
        assertTrue(json.get("content").isArray());
        assertTrue(json.get("content").size() > 0);
    }

    // ─── 5. Get Contact by ID ───────────────────────────────────
    @Test
    @Order(5)
    public void testGetContactById() throws Exception {
        HttpEntity<Void> entity = new HttpEntity<>(authHeaders());

        ResponseEntity<String> res = restTemplate.exchange(
                "/api/contacts/" + createdContactId, HttpMethod.GET, entity, String.class);

        assertEquals(HttpStatus.OK, res.getStatusCode());

        JsonNode json = objectMapper.readTree(res.getBody());
        assertEquals("Alice", json.get("firstName").asText());
        assertEquals(1, json.get("emailAddresses").size());
        assertEquals("alice@example.com", json.get("emailAddresses").get(0).get("email").asText());
    }

    // ─── 6. Update Contact ──────────────────────────────────────
    @Test
    @Order(6)
    public void testUpdateContact() throws Exception {
        Map<String, Object> body = Map.of(
                "firstName", "Alice",
                "lastName", "Johnson",
                "title", "Senior Engineer",
                "emailAddresses", List.of(
                        Map.of("email", "alice.johnson@example.com", "label", "WORK"),
                        Map.of("email", "alice.personal@example.com", "label", "PERSONAL")
                ),
                "phoneNumbers", List.of(
                        Map.of("number", "9876543210", "label", "WORK")
                )
        );

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, authHeaders());

        ResponseEntity<String> res = restTemplate.exchange(
                "/api/contacts/" + createdContactId, HttpMethod.PUT, entity, String.class);

        assertEquals(HttpStatus.OK, res.getStatusCode());

        JsonNode json = objectMapper.readTree(res.getBody());
        assertEquals("Johnson", json.get("lastName").asText());
        assertEquals(2, json.get("emailAddresses").size());
    }

    // ─── 7. Delete Contact ──────────────────────────────────────
    @Test
    @Order(7)
    public void testDeleteContact() {
        HttpEntity<Void> entity = new HttpEntity<>(authHeaders());

        ResponseEntity<String> res = restTemplate.exchange(
                "/api/contacts/" + createdContactId, HttpMethod.DELETE, entity, String.class);

        assertEquals(HttpStatus.NO_CONTENT, res.getStatusCode());

        // Verify it's gone
        ResponseEntity<String> getRes = restTemplate.exchange(
                "/api/contacts/" + createdContactId, HttpMethod.GET, entity, String.class);

        assertEquals(HttpStatus.NOT_FOUND, getRes.getStatusCode());
    }

    // ─── 8. Change Password ─────────────────────────────────────
    @Test
    @Order(8)
    public void testChangePassword() {
        Map<String, Object> body = Map.of(
                "oldPassword", "password123",
                "newPassword", "newpassword456"
        );

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, authHeaders());

        ResponseEntity<String> res = restTemplate.exchange(
                "/api/auth/change-password", HttpMethod.POST, entity, String.class);

        assertEquals(HttpStatus.NO_CONTENT, res.getStatusCode());
    }

    // ─── 9. Login with new password ─────────────────────────────
    @Test
    @Order(9)
    public void testLoginWithNewPassword() throws Exception {
        Map<String, Object> body = Map.of(
                "email", "integration@example.com",
                "password", "newpassword456"
        );

        ResponseEntity<String> res = restTemplate.postForEntity(
                "/api/auth/login", body, String.class);

        assertEquals(HttpStatus.OK, res.getStatusCode());

        JsonNode json = objectMapper.readTree(res.getBody());
        String newToken = json.get("token").asText();
        assertNotNull(newToken);
        assertFalse(newToken.isBlank());
    }

    // ─── 10. Export Contacts ─────────────────────────────────────
    @Test
    @Order(10)
    public void testExportContacts() {
        HttpEntity<Void> entity = new HttpEntity<>(authHeaders());
        ResponseEntity<String> res = restTemplate.exchange(
                "/api/contacts/export", HttpMethod.GET, entity, String.class);

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertEquals("text/csv;charset=UTF-8", res.getHeaders().getContentType().toString());
        assertTrue(res.getHeaders().getContentDisposition().getFilename().contains("contacts.csv"));
        assertNotNull(res.getBody());
        assertTrue(res.getBody().startsWith("First Name,Last Name,Title,Emails,Phone Numbers"));
    }

    // ─── 11. Import Contacts ─────────────────────────────────────
    @Test
    @Order(11)
    public void testImportContacts() throws Exception {
        String csvContent = "First Name,Last Name,Title,Emails,Phone Numbers\n" +
                "Imported1,User1,Engineer,WORK:imp1@example.com;PERSONAL:imp1.p@example.com,HOME:1111111111;OTHER:2222222222\n" +
                "Imported2,User2,Manager,,WORK:3333333333\n" +
                ",BlankFirst,Developer,test@example.com,\n" +
                "InvalidEmail,User3,Tester,invalid_email,\n";

        org.springframework.core.io.ByteArrayResource fileResource =
                new org.springframework.core.io.ByteArrayResource(csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8)) {
                    @Override
                    public String getFilename() {
                        return "contacts.csv";
                    }
                };

        org.springframework.util.LinkedMultiValueMap<String, Object> body = new org.springframework.util.LinkedMultiValueMap<>();
        body.add("file", fileResource);

        HttpHeaders headers = authHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        HttpEntity<org.springframework.util.LinkedMultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);

        ResponseEntity<String> res = restTemplate.postForEntity(
                "/api/contacts/import", entity, String.class);

        assertEquals(HttpStatus.OK, res.getStatusCode());

        JsonNode json = objectMapper.readTree(res.getBody());
        assertEquals(4, json.get("totalRows").asInt());
        assertEquals(2, json.get("importedSuccessfully").asInt());
        assertEquals(2, json.get("skippedCount").asInt());
        assertTrue(json.get("skippedReasons").size() > 0);
    }


    // ─── Helper ─────────────────────────────────────────────────
    private HttpHeaders authHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(jwtToken);
        return headers;
    }
}
