import React from 'react';
import Link from 'next/link';

interface LogoProps {
  className?: string;
  variant?: 'primary' | 'secondary' | 'monochrome' | 'coral';
}

export default function Logo({ className = '', variant = 'primary' }: LogoProps) {
  return (
    <Link href="/" className={`logo-container ${className}`} aria-label="The Mom Coach Home" style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
      <img 
        src="/PHOTO-2026-07-14-08-47-02.webp" 
        alt="The Mom Coach Logo" 
        fetchPriority="high"
        width={69}
        height={60}
        style={{ height: '60px', width: 'auto', objectFit: 'contain' }} 
      />
    </Link>
  );
}
