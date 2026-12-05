package com.peerup.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import static org.assertj.core.api.Assertions.assertThat;

import com.peerup.backend.catalog.CatalogService;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:peerup-test;DB_CLOSE_DELAY=-1")
class PeerUpBackendApplicationTests {
	@Autowired
	CatalogService catalog;

	@Test
	void contextLoads() {
	}

	@Test
	void seedsAndServesCourseContent() {
		assertThat(catalog.chapters()).hasSize(13);
		assertThat(catalog.sections(null)).hasSize(88);
		assertThat(catalog.section("2.4").contentBody()).contains("Медиана");
		assertThat(catalog.sections("медиана")).isNotEmpty();
	}

}
