import type { NextConfig } from 'next';

const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_URL || '';
const wsOrigin = process.env.NEXT_PUBLIC_BACKEND_WS_URL || '';

const cspValue = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src 'self' ${backendOrigin} ${wsOrigin} https://backend-payu-yt.vercel.app wss://backend-payu-yt.vercel.app http://localhost:4000 http://127.0.0.1:4000 ws://localhost:4000 ws://127.0.0.1:4000 http://127.0.0.1:9099 http://localhost:9099 https://identitytoolkit.googleapis.com https://securetoken.googleapis.com`.replace(/\s+/g, ' '),
  "frame-ancestors 'none'",
].join('; ');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: cspValue },
        ],
      },
    ];
  },
};

export default nextConfig;
