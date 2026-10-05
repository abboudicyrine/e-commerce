package com.ecommerce.contact.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.contact.dto.ContactMessageDto;
import com.ecommerce.contact.dto.ContactMessageRequest;
import com.ecommerce.contact.service.ContactService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public/contact")
@RequiredArgsConstructor
public class PublicContactController {

    private final ContactService contactService;

    @PostMapping
    public ResponseEntity<ApiResponse<ContactMessageDto>> createMessage(@Valid @RequestBody ContactMessageRequest request) {
        ContactMessageDto dto = contactService.createMessage(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Message envoyé avec succès", dto));
    }
}
