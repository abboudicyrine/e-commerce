package com.ecommerce.contact.service;

import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.contact.dto.ContactMessageDto;
import com.ecommerce.contact.dto.ContactMessageRequest;
import com.ecommerce.contact.entity.ContactMessage;
import com.ecommerce.contact.mapper.ContactMessageMapper;
import com.ecommerce.contact.repository.ContactMessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ContactService {

    private final ContactMessageRepository contactMessageRepository;
    private final ContactMessageMapper contactMessageMapper;

    @Transactional
    public ContactMessageDto createMessage(ContactMessageRequest request) {
        ContactMessage message = contactMessageMapper.toEntity(request);
        ContactMessage saved = contactMessageRepository.save(message);
        return contactMessageMapper.toDto(saved);
    }

    public List<ContactMessageDto> findAll() {
        return contactMessageRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(contactMessageMapper::toDto)
                .toList();
    }

    public ContactMessageDto findById(Long id) {
        ContactMessage message = contactMessageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ContactMessage", "id", id));
        return contactMessageMapper.toDto(message);
    }

    public long countUnread() {
        return contactMessageRepository.countByReadFalse();
    }

    @Transactional
    public ContactMessageDto markAsRead(Long id) {
        ContactMessage message = contactMessageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ContactMessage", "id", id));

        if (!message.isRead()) {
            message.setRead(true);
            message = contactMessageRepository.save(message);
        }

        return contactMessageMapper.toDto(message);
    }
}
