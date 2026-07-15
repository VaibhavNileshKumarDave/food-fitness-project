// src/components/Navbar.jsx
import React from 'react';

export default function Navbar() {
  return (
    <nav className="w-full max-w-7xl mx-auto px-6 py-4 flex justify-between items-center bg-transparent font-body">
      {/* Branding */}
      <div className="flex items-center space-x-2">
        <span className="text-2xl font-headline font-bold text-black-forest tracking-wide">
          Nutri<span className="text-olive-leaf">Vision</span>
        </span>
      </div>

      {/* Nav Links - Center */}
      <div className="hidden md:flex space-x-8 text-sm font-medium text-black-forest/80 transition-all
duration-300
hover:scale-105">
        <a href="#features" className="hover:text-olive-leaf transition-colors">Features</a>
        <a href="#how-to-use" className="hover:text-olive-leaf transition-colors">How to Use</a>
        <a href="#why" className="hover:text-olive-leaf transition-colors">Why Us?</a>
        <a href="#team" className="hover:text-olive-leaf transition-colors">Our Team</a>
      </div>

      {/* Profile Icon / Action */}
      <div className="flex items-center space-x-4">
        <button className="text-sm font-semibold text-black-forest hover:text-olive-leaf transition-colors">
          Login
        </button>
        <div className="w-10 h-10 bg-black-forest text-cornsilk rounded-full flex items-center justify-center font-bold text-sm shadow-md border border-olive-leaf">
          R
        </div>
      </div>
    </nav>
  );
}