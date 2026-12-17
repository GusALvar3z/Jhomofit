const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.resolve(__dirname),
  serverExternalPackages: ['better-sqlite3'],
};

module.exports = nextConfig;
