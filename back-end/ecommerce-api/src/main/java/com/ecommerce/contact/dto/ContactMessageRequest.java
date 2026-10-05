package com.ecommerce.contact.dto;

import com.ecommerce.contact.entity.ContactMessageType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContactMessageRequest {

    @NotNull(message = "Le type de demande est requis (CONTACT ou COMPLAINT)")
    private ContactMessageType type;

    @NotBlank(message = "Le nom complet est requis")
    @Size(max = 100, message = "Le nom complet ne doit pas dépasser 100 caractères")
    private String fullName;

    @NotBlank(message = "L'adresse email est requise")
    @Email(message = "L'adresse email n'est pas valide")
    @Size(max = 150, message = "L'adresse email ne doit pas dépasser 150 caractères")
    private String email;

    @Size(max = 20, message = "Le numéro de téléphone ne doit pas dépasser 20 caractères")
    private String phone;

    @NotBlank(message = "Le sujet est requis")
    @Size(max = 150, message = "Le sujet ne doit pas dépasser 150 caractères")
    private String subject;

    @NotBlank(message = "Le message est requis")
    @Size(min = 10, max = 1000, message = "Le message doit contenir entre 10 et 1000 caractères")
    private String message;
}
