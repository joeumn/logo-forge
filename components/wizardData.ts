import React from 'react';

// --- LOGO WIZARD DATA ---
export const logoWizardData = {
  colorPalettes: [
    { name: 'Tech & Trust', colors: ['#0A2A5B', '#4F86F7', '#E8EFFE'] },
    { name: 'Eco & Natural', colors: ['#2E7D32', '#81C784', '#F1F8E9'] },
    { name: 'Bold & Energetic', colors: ['#FF2E63', '#252A34', '#EAEAEA'] },
    { name: 'Luxury & Gold', colors: ['#BFA34B', '#231F20', '#FFFFFF'] },
    { name: 'Playful & Bright', colors: ['#FFC107', '#00BCD4', '#FF4081'] },
    { name: 'Corporate & Calm', colors: ['#455A64', '#90A4AE', '#ECEFF1'] },
  ],
  logoStyles: [
    // FIX: Replaced JSX with React.createElement to be compatible with .ts files.
    { name: 'Minimalist', icon: React.createElement('svg', { xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.5, stroke: "currentColor" }, React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M3.75 9.75h16.5m-16.5 4.5h16.5m-16.5 4.5h16.5" })) },
    { name: 'Geometric', icon: React.createElement('svg', { xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.5, stroke: "currentColor" }, React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9.75l-9-5.25m9 5.25l9-5.25" })) },
    { name: 'Organic', icon: React.createElement('svg', { xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.5, stroke: "currentColor" }, React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M12 3.75c-5.484 0-9.75 4.48-9.75 9.75 0 2.13.63 4.13 1.75 5.85m16-5.85c0-5.27-4.27-9.75-9.75-9.75S2.25 8.48 2.25 13.75c0 1.55.38 3.02.98 4.35" })) },
    { name: 'Vintage', icon: React.createElement('svg', { xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.5, stroke: "currentColor" }, React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M5.25 14.25h13.5m-13.5 0V10.5a3.75 3.75 0 013.75-3.75h6a3.75 3.75 0 013.75 3.75v3.75m-13.5 0h13.5m-13.5 0a3.75 3.75 0 00-3.75 3.75v.75c0 2.071 1.679 3.75 3.75 3.75h6.75a3.75 3.75 0 003.75-3.75v-.75a3.75 3.75 0 00-3.75-3.75H5.25z" })) },
    { name: 'Abstract', icon: React.createElement('svg', { xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.5, stroke: "currentColor" }, React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M6 18L18 6M6 6l12 12" })) },
    { name: 'Mascot', icon: React.createElement('svg', { xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.5, stroke: "currentColor" }, React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9 9.75h.008v.008H9V9.75zm6 0h.008v.008H15V9.75z" })) },
  ],
  brandKeywords: [
    'Trustworthy', 'Innovative', 'Friendly', 'Premium', 'Bold',
    'Playful', 'Calm', 'Sustainable', 'Futuristic', 'Classic',
    'Elegant', 'Energetic',
  ],
};

// --- ANIMATION WIZARD DATA ---
export const animationWizardData = {
    pace: [
        { name: 'Slow & Elegant', description: 'Graceful, deliberate movements for a sophisticated feel.' },
        { name: 'Moderate & Confident', description: 'A standard, professional pace suitable for most brands.' },
        { name: 'Fast & Energetic', description: 'Quick, snappy motion to grab attention and create excitement.' },
    ],
    mood: [
        { name: 'Professional' }, { name: 'Playful' }, { name: 'Minimalist' },
        { name: 'Dramatic' }, { name: 'Futuristic' }, { name: 'Magical' },
    ],
    effect: [
        { name: 'Particle Build', description: 'The logo forms from a collection of swirling particles.' },
        { name: 'Liquid Morph', description: 'A fluid, liquid-like animation that forms the final shape.' },
        { name: 'Line Art Draw', description: 'The logo is drawn onto the screen by invisible lines.' },
        { name: 'Fragment & Assemble', description: 'The logo breaks into pieces and then reassembles.' },
        { name: 'Soft Glow Reveal', description: 'A gentle light sweeps across to reveal the logo.' },
        { name: '3D Extrude', description: 'The 2D logo gains depth and appears to be a 3D object.' },
    ]
};
