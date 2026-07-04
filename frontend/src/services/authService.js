import { buildHttpError } from "./errorUtils";

const API_URL = `${import.meta.env.VITE_API_URL}/auth`;

export const signup = async (formData) => {
  const response = await fetch(`${API_URL}/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(formData)
  });

  if (!response.ok) {
    throw await buildHttpError(response, "Signup failed");
  }

  return response.json();
};

export const login = async (email, password) => {
  const response = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      email,
      password
    })
  });

  if (!response.ok) {
    throw await buildHttpError(response, "Login failed");
  }

  return response.json(); // { token }
};

// ✅ NEW
export const verifyEmail = async (token) => {
  const response = await fetch(`${API_URL}/verify?token=${encodeURIComponent(token)}`);
  if (!response.ok) {
    throw await buildHttpError(response, "Verification failed");
  }
  return response.json();
};

// ✅ NEW
export const resendVerification = async (email) => {
  const response = await fetch(`${API_URL}/resend-verification?email=${encodeURIComponent(email)}`, {
    method: "POST"
  });
  if (!response.ok) {
    throw await buildHttpError(response, "Failed to resend verification email");
  }
  return response.json();
};