package com.ecommerce.contact.mapper;

import com.ecommerce.contact.dto.ContactMessageDto;
import com.ecommerce.contact.dto.ContactMessageRequest;
import com.ecommerce.contact.entity.ContactMessage;
import org.springframework.stereotype.Component;

@Component
public class ContactMessageMapper {

    public ContactMessage toEntity(ContactMessageRequest request) {
        if (request == null) {
            return null;
        }

        return ContactMessage.builder()
                .type(request.getType())
                .fullName(request.getFullName() != null ? request.getFullName().trim() : null)
                .email(request.getEmail() != null ? request.getEmail().trim().toLowerCase() : null)
                .phone(request.getPhone() != null && !request.getPhone().trim().isEmpty() ? request.getPhone().trim() : null)
                .subject(request.getSubject() != null ? request.getSubject().trim() : null)
                .message(request.getMessage() != null ? request.getMessage().trim() : null)
                .read(false)
                .build();
    }

    public ContactMessageDto toDto(ContactMessage entity) {
        if (entity == null) {
            return null;
        }

        return ContactMessageDto.builder()
                .id(entity.getId())
                .type(entity.getType())
                .fullName(entity.getFullName())
                .email(entity.getEmail())
                .phone(entity.getPhone())
                .subject(entity.getSubject())
                .message(entity.getMessage())
                .read(entity.isRead())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}
