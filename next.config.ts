import path from 'node:path';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

export default function createNextConfig(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    reactStrictMode: true,
    outputFileTracingRoot: path.resolve(__dirname),
    // Isolate dev artifacts (.next-dev) from production build artifacts (.next)
    // so running `next build` never deletes manifests out from under a running `next dev` server.
    distDir: isDev ? '.next-dev' : '.next',
    onDemandEntries: {
      maxInactiveAge: 60 * 60 * 1000,
      pagesBufferLength: 10,
    },
    webpack: (config) => {
      config.resolve.extensionAlias = {
        '.js': ['.ts', '.tsx', '.js'],
        '.mjs': ['.mts', '.mjs'],
      };
      return config;
    },
  };
}
