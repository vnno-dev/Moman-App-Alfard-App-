import { createAuthClient } from 'better-auth/react';
import { API_BASE_URL } from './apiClient';

export const authClient = createAuthClient({
  baseURL: API_BASE_URL,
  fetchOptions: {
    credentials: 'include',
  },
});
