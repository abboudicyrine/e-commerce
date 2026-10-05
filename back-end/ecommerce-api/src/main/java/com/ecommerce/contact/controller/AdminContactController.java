package com.ecommerce.contact.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.contact.dto.ContactMessageDto;
import com.ecommerce.contact.service.ContactService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/contact-messages")
@RequiredArgsConstructor
public class AdminContactController {

    private final ContactService contactService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ContactMessageDto>>> findAll() {
        return ResponseEntity.ok(ApiResponse.success(contactService.findAll()));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> countUnread() {
        return ResponseEntity.ok(ApiResponse.success(contactService.countUnread()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ContactMessageDto>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(contactService.findById(id)));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<ContactMessageDto>> markAsRead(@PathVariable Long id) {
        ContactMessageDto dto = contactService.markAsRead(id);
        return ResponseEntity.ok(ApiResponse.success("Message marqué comme lu", dto));
    }
}
