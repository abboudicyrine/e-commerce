package com.ecommerce.contact.repository;

import com.ecommerce.contact.entity.ContactMessage;
import com.ecommerce.contact.entity.ContactMessageType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ContactMessageRepository extends JpaRepository<ContactMessage, Long> {

    List<ContactMessage> findAllByOrderByCreatedAtDesc();

    List<ContactMessage> findByTypeOrderByCreatedAtDesc(ContactMessageType type);

    List<ContactMessage> findByReadFalseOrderByCreatedAtDesc();

    long countByReadFalse();
}
