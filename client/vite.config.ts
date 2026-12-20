import {defineConfig} from 'vite';
export default defineConfig({base:process.env.GITHUB_ACTIONS?'/superstore-simulator-3d/':'/',build:{target:'es2022'}});
