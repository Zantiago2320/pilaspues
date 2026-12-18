package com.ingeweb.pilaspues;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class PilaspuesApplication {

	public static void main(String[] args) {
		SpringApplication.run(PilaspuesApplication.class, args);
	}

}
