/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@workspace/ui', '@workspace/types'],
  output: 'standalone',
};

export default nextConfig;
