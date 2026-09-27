package com.ecommerce.product;

import com.ecommerce.auth.dto.LoginRequest;
import com.ecommerce.category.entity.Category;
import com.ecommerce.category.repository.CategoryRepository;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.repository.ProductRepository;
import com.ecommerce.productimage.entity.ProductImage;
import com.ecommerce.productimage.repository.ProductImageRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class PublicCatalogIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private ProductImageRepository productImageRepository;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    private Category activeCategory;
    private Category inactiveCategory;
    private Product activeProduct1;
    private Product activeProduct2;
    private Product inactiveProduct;
    private Product productInInactiveCategory;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .apply(springSecurity())
                .build();
        objectMapper = new ObjectMapper();

        // Setup test data
        activeCategory = categoryRepository.save(Category.builder()
                .name("Maroquinerie Luxe " + System.currentTimeMillis())
                .slug("maroquinerie-luxe-" + System.currentTimeMillis())
                .active(true)
                .build());

        inactiveCategory = categoryRepository.save(Category.builder()
                .name("Catégorie Archivée " + System.currentTimeMillis())
                .slug("categorie-archivee-" + System.currentTimeMillis())
                .active(false)
                .build());

        activeProduct1 = productRepository.save(Product.builder()
                .name("Portefeuille Cuir Noir " + System.currentTimeMillis())
                .slug("portefeuille-cuir-noir-" + System.currentTimeMillis())
                .price(new BigDecimal("129.900"))
                .stockQuantity(15)
                .active(true)
                .category(activeCategory)
                .build());

        // Attach 2 images to activeProduct1 (one secondary, one main)
        productImageRepository.save(ProductImage.builder()
                .product(activeProduct1)
                .fileName("secondary.jpg")
                .filePath("uploads/products/" + activeProduct1.getId() + "/secondary.jpg")
                .mainImage(false)
                .displayOrder(1)
                .build());

        productImageRepository.save(ProductImage.builder()
                .product(activeProduct1)
                .fileName("main-wallet.jpg")
                .filePath("uploads/products/" + activeProduct1.getId() + "/main-wallet.jpg")
                .mainImage(true)
                .displayOrder(2)
                .build());

        activeProduct2 = productRepository.save(Product.builder()
                .name("Sac Bandoulière Or " + System.currentTimeMillis())
                .slug("sac-bandouliere-or-" + System.currentTimeMillis())
                .price(new BigDecimal("289.000"))
                .stockQuantity(0) // Out of stock
                .active(true)
                .category(activeCategory)
                .build());
        // activeProduct2 has NO images (test placeholder fallback)

        inactiveProduct = productRepository.save(Product.builder()
                .name("Produit Inactif " + System.currentTimeMillis())
                .slug("produit-inactif-" + System.currentTimeMillis())
                .price(new BigDecimal("50.000"))
                .stockQuantity(5)
                .active(false)
                .category(activeCategory)
                .build());

        productInInactiveCategory = productRepository.save(Product.builder()
                .name("Produit de Catégorie Inactive " + System.currentTimeMillis())
                .slug("produit-cat-inactive-" + System.currentTimeMillis())
                .price(new BigDecimal("75.000"))
                .stockQuantity(10)
                .active(true)
                .category(inactiveCategory)
                .build());
    }

    @Test
    @DisplayName("GET /api/public/categories must be public and return ONLY active categories")
    void shouldReturnOnlyActiveCategoriesPublicly() throws Exception {
        mockMvc.perform(get("/api/public/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[*].id", hasItem(activeCategory.getId().intValue())))
                .andExpect(jsonPath("$.data[*].id", not(hasItem(inactiveCategory.getId().intValue()))));
    }

    @Test
    @DisplayName("GET /api/public/products must be public and return ONLY active products from active categories")
    void shouldReturnOnlyActiveProductsFromActiveCategories() throws Exception {
        mockMvc.perform(get("/api/public/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                // Active products in active categories must be present
                .andExpect(jsonPath("$.data[*].id", hasItem(activeProduct1.getId().intValue())))
                .andExpect(jsonPath("$.data[*].id", hasItem(activeProduct2.getId().intValue())))
                // Inactive product must NOT be present
                .andExpect(jsonPath("$.data[*].id", not(hasItem(inactiveProduct.getId().intValue()))))
                // Product in inactive category must NOT be present
                .andExpect(jsonPath("$.data[*].id", not(hasItem(productInInactiveCategory.getId().intValue()))));
    }

    @Test
    @DisplayName("GET /api/public/products must resolve mainImageUrl strictly from mainImage=true (Single image)")
    void shouldIncludeOnlyMainImageUrl() throws Exception {
        mockMvc.perform(get("/api/public/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.id == " + activeProduct1.getId() + ")].mainImageUrl",
                        contains("/api/public/images/products/" + activeProduct1.getId() + "/main-wallet.jpg")))
                .andExpect(jsonPath("$.data[?(@.id == " + activeProduct2.getId() + ")].mainImageUrl",
                        contains(nullValue())));
    }

    @Test
    @DisplayName("GET /api/public/products?categoryId=... must filter by category")
    void shouldFilterProductsByCategory() throws Exception {
        mockMvc.perform(get("/api/public/products").param("categoryId", activeCategory.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].id", hasItem(activeProduct1.getId().intValue())))
                .andExpect(jsonPath("$.data[*].id", hasItem(activeProduct2.getId().intValue())));
    }

    @Test
    @DisplayName("POST/PUT/DELETE /api/public/products must NOT be allowed (Method Not Allowed or Unauthorized)")
    void shouldForbidWriteOperationsOnPublicEndpoints() throws Exception {
        mockMvc.perform(post("/api/public/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Hacked\"}"))
                .andExpect(status().isMethodNotAllowed());

        mockMvc.perform(put("/api/public/products/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Hacked\"}"))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/public/products/1"))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Admin endpoints must still require JWT authentication (No regression)")
    void adminEndpointsMustStillRequireAuth() throws Exception {
        mockMvc.perform(get("/api/admin/products"))
                .andExpect(status().isUnauthorized());

        // Login as admin
        LoginRequest loginRequest = LoginRequest.builder()
                .email("admin@ecommerce.local")
                .password("Admin1234!")
                .build();

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode responseNode = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String token = responseNode.path("data").path("token").asText();

        // Access admin endpoint with Bearer token
        mockMvc.perform(get("/api/admin/products")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @DisplayName("GET /api/public/products/slug/{slug} for active product should return 200 with product details")
    void shouldReturnActiveProductBySlug() throws Exception {
        mockMvc.perform(get("/api/public/products/slug/" + activeProduct1.getSlug()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(activeProduct1.getId()))
                .andExpect(jsonPath("$.data.name").value(activeProduct1.getName()))
                .andExpect(jsonPath("$.data.slug").value(activeProduct1.getSlug()))
                .andExpect(jsonPath("$.data.mainImageUrl").value("/api/public/images/products/" + activeProduct1.getId() + "/main-wallet.jpg"));
    }

    @Test
    @DisplayName("GET /api/public/products/slug/{slug} for inactive product must return 404")
    void shouldReturn404ForInactiveProductBySlug() throws Exception {
        mockMvc.perform(get("/api/public/products/slug/" + inactiveProduct.getSlug()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("GET /api/public/products/slug/{slug} for product in inactive category must return 404")
    void shouldReturn404ForProductInInactiveCategoryBySlug() throws Exception {
        mockMvc.perform(get("/api/public/products/slug/" + productInInactiveCategory.getSlug()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("GET /api/public/products/{productId}/images should return all images ordered by displayOrder with mainImage identified")
    void shouldReturnProductImagesInOrderWithoutJwt() throws Exception {
        mockMvc.perform(get("/api/public/products/" + activeProduct1.getId() + "/images"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andExpect(jsonPath("$.data[0].displayOrder").value(1))
                .andExpect(jsonPath("$.data[0].mainImage").value(false))
                .andExpect(jsonPath("$.data[0].url").value("/api/public/images/products/" + activeProduct1.getId() + "/secondary.jpg"))
                .andExpect(jsonPath("$.data[1].displayOrder").value(2))
                .andExpect(jsonPath("$.data[1].mainImage").value(true))
                .andExpect(jsonPath("$.data[1].url").value("/api/public/images/products/" + activeProduct1.getId() + "/main-wallet.jpg"));
    }

    @Test
    @DisplayName("GET /api/public/products/{productId}/images for product without images returns 200 with empty list")
    void shouldReturnEmptyListForProductWithoutImages() throws Exception {
        mockMvc.perform(get("/api/public/products/" + activeProduct2.getId() + "/images"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.data", hasSize(0)));
    }

    @Test
    @DisplayName("GET /api/public/products/{productId}/images for inactive product returns 404")
    void shouldReturn404ForInactiveProductImages() throws Exception {
        mockMvc.perform(get("/api/public/products/" + inactiveProduct.getId() + "/images"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("GET /api/public/products/{productId}/images for product in inactive category returns 404")
    void shouldReturn404ForProductInInactiveCategoryImages() throws Exception {
        mockMvc.perform(get("/api/public/products/" + productInInactiveCategory.getId() + "/images"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("POST /api/public/products/{productId}/images must NOT be allowed (Method Not Allowed)")
    void shouldForbidPublicUpload() throws Exception {
        mockMvc.perform(post("/api/public/products/" + activeProduct1.getId() + "/images"))
                .andExpect(status().isMethodNotAllowed());
    }

    @Test
    @DisplayName("DELETE /api/public/products/{productId}/images/{imageId} must NOT be allowed")
    void shouldForbidPublicDelete() throws Exception {
        mockMvc.perform(delete("/api/public/products/" + activeProduct1.getId() + "/images/1"))
                .andExpect(status().isNotFound());
    }
}
