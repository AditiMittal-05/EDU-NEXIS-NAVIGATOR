package com.edu_nexis_navigator.Userservice.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.edu_nexis_navigator.Userservice.entity.PasswordResetTokenEntity;
import com.edu_nexis_navigator.Userservice.entity.UserEntity;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetTokenEntity , Long> {
	Optional<PasswordResetTokenEntity> findByToken(String token);
	void deleteByUser(UserEntity user);
}
