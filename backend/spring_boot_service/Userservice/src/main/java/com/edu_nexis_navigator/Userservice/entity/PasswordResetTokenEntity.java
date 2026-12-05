package com.edu_nexis_navigator.Userservice.entity;

import java.time.Instant;

import jakarta.persistence.*;

@Entity
@Table(name = "password_reset_tokens")
public class PasswordResetTokenEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private long id;
	
	@Column(nullable = false, unique = true)
    private String token;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserEntity user;

    @Column(nullable = false)
    private Instant expiryTime;

    @Column(nullable = false)
    private boolean used = false;

	public long getId() {
		return id;
	}

	public void setId(long id) {
		this.id = id;
	}

	public String getToken() {
		return token;
	}

	public void setToken(String token) {
		this.token = token;
	}

	public UserEntity getUser() {
		return user;
	}

	public void setUser(UserEntity user) {
		this.user = user;
	}

	public Instant getExpiryTime() {
		return expiryTime;
	}

	public void setExpiryTime(Instant expiryTime) {
		this.expiryTime = expiryTime;
	}

	public boolean isUsed() {
		return used;
	}

	public void setUsed(boolean used) {
		this.used = used;
	}
    
    public boolean isExpired() {
    	return Instant.now().isAfter(expiryTime);
    }

	public PasswordResetTokenEntity(String token, UserEntity user, Instant expiryTime, boolean used) {
		this.token = token;
		this.user = user;
		this.expiryTime = expiryTime;
		this.used = used;
	}
    
	public PasswordResetTokenEntity() {
    }
    
}
