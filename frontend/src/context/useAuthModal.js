import { useContext } from 'react';
import { AuthModalContext } from './AuthModalContextValue.js';

export function useAuthModal() {
  return useContext(AuthModalContext);
}
