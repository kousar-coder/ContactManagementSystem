package com.cms.contactmanagement.controller;

import com.cms.contactmanagement.dto.ContactRequestDto;
import com.cms.contactmanagement.dto.ContactResponseDto;
import com.cms.contactmanagement.dto.EmailAddressResponseDto;
import com.cms.contactmanagement.dto.PhoneNumberResponseDto;
import com.cms.contactmanagement.entity.Contact;
import com.cms.contactmanagement.entity.EmailAddress;
import com.cms.contactmanagement.entity.PhoneNumber;
import com.cms.contactmanagement.entity.User;
import com.cms.contactmanagement.repository.UserRepository;
import com.cms.contactmanagement.service.ContactService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import com.cms.contactmanagement.dto.ImportResultDto;
import com.cms.contactmanagement.entity.EmailLabel;
import com.cms.contactmanagement.entity.PhoneLabel;
import com.opencsv.CSVReader;
import com.opencsv.exceptions.CsvValidationException;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.multipart.MultipartFile;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.util.ArrayList;
import java.util.stream.Collectors;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/contacts")
@RequiredArgsConstructor
public class ContactController {

    private final ContactService contactService;
    private final UserRepository userRepository;

    @PostMapping
    public ResponseEntity<ContactResponseDto> create(@Valid @RequestBody ContactRequestDto request) {
        log.info("Create contact request received");
        Contact saved = contactService.createContact(toEntity(request));
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(saved));
    }

    @GetMapping
    public ResponseEntity<Page<ContactResponseDto>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search
    ) {
        Pageable pageable = PageRequest.of(page, size);

        Page<Contact> result = (search == null || search.isBlank())
                ? contactService.getAllContacts(pageable)
                : contactService.searchContacts(search, pageable);

        return ResponseEntity.ok(result.map(this::toResponse));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ContactResponseDto> getById(@PathVariable Long id) {
        Contact contact = contactService.getContactById(id);
        return ResponseEntity.ok(toResponse(contact));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ContactResponseDto> update(
            @PathVariable Long id,
            @Valid @RequestBody ContactRequestDto request
    ) {
        Contact updated = contactService.updateContact(id, toEntity(request));
        return ResponseEntity.ok(toResponse(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        contactService.deleteContact(id);
        return ResponseEntity.noContent().build();
    }

    private static final java.util.regex.Pattern EMAIL_PATTERN =
            java.util.regex.Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,6}$");

    private static final java.util.regex.Pattern PHONE_PATTERN =
            java.util.regex.Pattern.compile("^[0-9+\\-\\(\\)\\s]{3,20}$");

    private boolean isValidEmail(String email) {
        return email != null && EMAIL_PATTERN.matcher(email).matches();
    }

    private boolean isValidPhone(String phone) {
        return phone != null && PHONE_PATTERN.matcher(phone).matches();
    }

    private String formatEmailsForCsv(List<EmailAddress> emails) {
        if (emails == null || emails.isEmpty()) {
            return "";
        }
        return emails.stream()
                .map(e -> (e.getLabel() != null ? e.getLabel().name() : "OTHER") + ":" + e.getEmail())
                .collect(Collectors.joining(";"));
    }

    private String formatPhonesForCsv(List<PhoneNumber> phones) {
        if (phones == null || phones.isEmpty()) {
            return "";
        }
        return phones.stream()
                .map(p -> (p.getLabel() != null ? p.getLabel().name() : "OTHER") + ":" + p.getNumber())
                .collect(Collectors.joining(";"));
    }

    private String escapeCsv(String value) {
        if (value == null) {
            return "";
        }
        String escaped = value.replace("\"", "\"\"");
        if (escaped.contains(",") || escaped.contains("\"") || escaped.contains("\n") || escaped.contains(";")) {
            return "\"" + escaped + "\"";
        }
        return escaped;
    }

    @GetMapping("/export")
    public void exportContacts(HttpServletResponse response) throws IOException {
        Long userId = currentUserId();
        log.info("Export contacts request received for userId={}", userId);
        List<Contact> contacts = contactService.getAllContactsList();

        response.setContentType("text/csv");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Content-Disposition", "attachment; filename=contacts.csv");

        try (PrintWriter writer = response.getWriter()) {
            // Write header
            writer.println("First Name,Last Name,Title,Emails,Phone Numbers");

            for (Contact c : contacts) {
                String firstName = escapeCsv(c.getFirstName());
                String lastName = escapeCsv(c.getLastName());
                String title = escapeCsv(c.getTitle());
                String emails = escapeCsv(formatEmailsForCsv(c.getEmailAddresses()));
                String phones = escapeCsv(formatPhonesForCsv(c.getPhoneNumbers()));

                writer.println(String.format("%s,%s,%s,%s,%s", firstName, lastName, title, emails, phones));
            }
            writer.flush();
        }

        log.info("Contacts exported successfully. Count={}, userId={}", contacts.size(), userId);
    }

    @PostMapping("/import")
    public ResponseEntity<ImportResultDto> importContacts(@RequestParam("file") MultipartFile file) {
        Long userId = currentUserId();
        log.info("Import contacts request received for userId={}. Filename={}", userId, file.getOriginalFilename());

        int totalRows = 0;
        int importedSuccessfully = 0;
        int skippedCount = 0;
        List<String> skippedReasons = new ArrayList<>();
        List<Contact> validContacts = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream()));
             CSVReader csvReader = new CSVReader(reader)) {

            String[] header = csvReader.readNext();
            if (header == null) {
                return ResponseEntity.badRequest().body(ImportResultDto.builder()
                        .totalRows(0)
                        .importedSuccessfully(0)
                        .skippedCount(0)
                        .skippedReasons(List.of("CSV file is empty"))
                        .build());
            }

            // Map headers to column indices
            int firstNameIdx = -1;
            int lastNameIdx = -1;
            int titleIdx = -1;
            int emailsIdx = -1;
            int phonesIdx = -1;

            for (int i = 0; i < header.length; i++) {
                String col = header[i].trim().toLowerCase();
                if (col.equals("first name")) firstNameIdx = i;
                else if (col.equals("last name")) lastNameIdx = i;
                else if (col.equals("title")) titleIdx = i;
                else if (col.equals("emails")) emailsIdx = i;
                else if (col.equals("phone numbers")) phonesIdx = i;
            }

            if (firstNameIdx == -1 || lastNameIdx == -1) {
                return ResponseEntity.badRequest().body(ImportResultDto.builder()
                        .totalRows(0)
                        .importedSuccessfully(0)
                        .skippedCount(0)
                        .skippedReasons(List.of("Missing required columns: 'First Name' or 'Last Name'"))
                        .build());
            }

            String[] row;
            while ((row = csvReader.readNext()) != null) {
                totalRows++;

                // Check row length
                if (row.length <= firstNameIdx || row.length <= lastNameIdx) {
                    skippedCount++;
                    skippedReasons.add("Row " + totalRows + ": Row length is shorter than required name columns");
                    log.warn("Import skip - Row {}: shorter than name columns", totalRows);
                    continue;
                }

                String firstName = row[firstNameIdx].trim();
                String lastName = row[lastNameIdx].trim();

                if (firstName.isEmpty() || lastName.isEmpty()) {
                    skippedCount++;
                    skippedReasons.add("Row " + totalRows + ": First name or last name is blank");
                    log.warn("Import skip - Row {}: First name or last name is blank", totalRows);
                    continue;
                }

                String title = (titleIdx != -1 && row.length > titleIdx) ? row[titleIdx].trim() : "";

                Contact contact = new Contact();
                contact.setFirstName(firstName);
                contact.setLastName(lastName);
                contact.setTitle(title.isEmpty() ? null : title);

                boolean rowValid = true;

                // Parse Emails
                if (emailsIdx != -1 && row.length > emailsIdx) {
                    String emailsCell = row[emailsIdx].trim();
                    if (!emailsCell.isEmpty()) {
                        String[] emailTokens = emailsCell.split(";");
                        for (String token : emailTokens) {
                            token = token.trim();
                            if (token.isEmpty()) continue;

                            String labelStr = "OTHER";
                            String emailVal = token;
                            if (token.contains(":")) {
                                int colonIdx = token.indexOf(":");
                                labelStr = token.substring(0, colonIdx).trim().toUpperCase();
                                emailVal = token.substring(colonIdx + 1).trim();
                            }

                            // Validate email format (standard regex)
                            if (!isValidEmail(emailVal)) {
                                rowValid = false;
                                skippedCount++;
                                skippedReasons.add("Row " + totalRows + ": Invalid email format '" + emailVal + "'");
                                log.warn("Import skip - Row {}: Invalid email format '{}'", totalRows, emailVal);
                                break;
                            }

                            EmailLabel label = EmailLabel.OTHER;
                            try {
                                label = EmailLabel.valueOf(labelStr);
                            } catch (IllegalArgumentException e) {
                                // Default to OTHER
                                log.debug("Defaulting invalid email label '{}' to OTHER on row {}", labelStr, totalRows);
                            }

                            EmailAddress emailAddress = new EmailAddress();
                            emailAddress.setEmail(emailVal);
                            emailAddress.setLabel(label);
                            emailAddress.setContact(contact);
                            contact.getEmailAddresses().add(emailAddress);
                        }
                    }
                }

                if (!rowValid) continue;

                // Parse Phone Numbers
                if (phonesIdx != -1 && row.length > phonesIdx) {
                    String phonesCell = row[phonesIdx].trim();
                    if (!phonesCell.isEmpty()) {
                        String[] phoneTokens = phonesCell.split(";");
                        for (String token : phoneTokens) {
                            token = token.trim();
                            if (token.isEmpty()) continue;

                            String labelStr = "OTHER";
                            String phoneVal = token;
                            if (token.contains(":")) {
                                int colonIdx = token.indexOf(":");
                                labelStr = token.substring(0, colonIdx).trim().toUpperCase();
                                phoneVal = token.substring(colonIdx + 1).trim();
                            }

                            // Validate phone format (basic check)
                            if (!isValidPhone(phoneVal)) {
                                rowValid = false;
                                skippedCount++;
                                skippedReasons.add("Row " + totalRows + ": Invalid phone number format '" + phoneVal + "'");
                                log.warn("Import skip - Row {}: Invalid phone format '{}'", totalRows, phoneVal);
                                break;
                            }

                            PhoneLabel label = PhoneLabel.OTHER;
                            try {
                                label = PhoneLabel.valueOf(labelStr);
                            } catch (IllegalArgumentException e) {
                                // Default to OTHER
                                log.debug("Defaulting invalid phone label '{}' to OTHER on row {}", labelStr, totalRows);
                            }

                            PhoneNumber phoneNumber = new PhoneNumber();
                            phoneNumber.setNumber(phoneVal);
                            phoneNumber.setLabel(label);
                            phoneNumber.setContact(contact);
                            contact.getPhoneNumbers().add(phoneNumber);
                        }
                    }
                }

                if (!rowValid) continue;

                validContacts.add(contact);
                importedSuccessfully++;
            }

        } catch (IOException e) {
            log.error("Failed to parse CSV file", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ImportResultDto.builder()
                            .totalRows(totalRows)
                            .importedSuccessfully(importedSuccessfully)
                            .skippedCount(skippedCount)
                            .skippedReasons(List.of("Error reading CSV file: " + e.getMessage()))
                            .build());
        } catch (CsvValidationException e) {
            log.error("CSV validation error occurred", e);
            return ResponseEntity.badRequest()
                    .body(ImportResultDto.builder()
                            .totalRows(totalRows)
                            .importedSuccessfully(importedSuccessfully)
                            .skippedCount(skippedCount)
                            .skippedReasons(List.of("Invalid CSV format: " + e.getMessage()))
                            .build());
        }

        // Save valid contacts if any
        if (!validContacts.isEmpty()) {
            contactService.bulkSaveContacts(validContacts);
        }

        log.info("CSV Import completed: Total={}, Success={}, Skipped={}, userId={}", totalRows, importedSuccessfully, skippedCount, userId);

        return ResponseEntity.ok(ImportResultDto.builder()
                .totalRows(totalRows)
                .importedSuccessfully(importedSuccessfully)
                .skippedCount(skippedCount)
                .skippedReasons(skippedReasons)
                .build());
    }

    private Long currentUserId() {
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        String email = auth != null ? String.valueOf(auth.getPrincipal()) : null;
        if (email == null || email.isBlank()) {
            throw new com.cms.contactmanagement.exception.UserNotFoundException("Unauthorized");
        }
        return userRepository.findByEmail(email)
                .map(User::getId)
                .orElseThrow(() -> new com.cms.contactmanagement.exception.UserNotFoundException("User not found"));
    }

    private Contact toEntity(ContactRequestDto dto) {
        Contact c = new Contact();
        c.setFirstName(dto.getFirstName());
        c.setLastName(dto.getLastName());
        c.setTitle(dto.getTitle());

        List<EmailAddress> emails = dto.getEmailAddresses().stream().map(e -> {
            EmailAddress entity = new EmailAddress();
            entity.setEmail(e.getEmail());
            entity.setLabel(e.getLabel());
            entity.setContact(c);
            return entity;
        }).toList();

        List<PhoneNumber> phones = dto.getPhoneNumbers().stream().map(p -> {
            PhoneNumber entity = new PhoneNumber();
            entity.setNumber(p.getNumber());
            entity.setLabel(p.getLabel());
            entity.setContact(c);
            return entity;
        }).toList();

        c.getEmailAddresses().clear();
        c.getEmailAddresses().addAll(emails);

        c.getPhoneNumbers().clear();
        c.getPhoneNumbers().addAll(phones);

        return c;
    }

    private ContactResponseDto toResponse(Contact c) {
        return ContactResponseDto.builder()
                .id(c.getId())
                .firstName(c.getFirstName())
                .lastName(c.getLastName())
                .title(c.getTitle())
                .createdAt(c.getCreatedAt())
                .updatedAt(c.getUpdatedAt())
                .emailAddresses(c.getEmailAddresses().stream()
                        .map(e -> EmailAddressResponseDto.builder()
                                .id(e.getId())
                                .email(e.getEmail())
                                .label(e.getLabel())
                                .build())
                        .toList())
                .phoneNumbers(c.getPhoneNumbers().stream()
                        .map(p -> PhoneNumberResponseDto.builder()
                                .id(p.getId())
                                .number(p.getNumber())
                                .label(p.getLabel())
                                .build())
                        .toList())
                .build();
    }
}

