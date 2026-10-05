package com.ecommerce.contact.dto;

import com.ecommerce.contact.entity.ContactMessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContactMessageDto {

    private Long id;
    private ContactMessageType type;
    private String fullName;
    private String email;
    private String phone;
    private String subject;
    private String message;
    private boolean read;
    private LocalDateTime createdAt;
}
