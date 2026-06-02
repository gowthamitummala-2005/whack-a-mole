package com.whackamole;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    public String register(User user) {
        try {
            Optional<User> existing = userRepository.findByUsername(user.getUsername());
            if (existing.isPresent()) {
                return "USERNAME_EXISTS";
            }
            userRepository.save(user);
            return "SUCCESS";
        } catch (Exception e) {
            return "ERROR: " + e.getMessage();
        }
    }

    public String login(User user) {
        try {
            Optional<User> existing = userRepository.findByUsername(user.getUsername());
            if (existing.isEmpty()) {
                return "USER_NOT_FOUND";
            }
            if (!existing.get().getPassword().equals(user.getPassword())) {
                return "WRONG_PASSWORD";
            }
            return "SUCCESS";
        } catch (Exception e) {
            return "ERROR: " + e.getMessage();
        }
    }
}