import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/todo/', // Ensure assets load correctly on Nginx subpath
  resolve: {
    alias: {
      'react-native': 'react-native-web',
    },
  },
});
