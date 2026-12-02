/**
 * Generate PNG icons from SVG
 * Run with: node scripts/generate-icons.js
 */

const fs = require('fs');
const path = require('path');

// Simple SVG to create icons programmatically
const createIconSVG = (size) => `
<svg width="${size}" height="${size}" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
  <!-- Background Circle -->
  <circle cx="64" cy="64" r="60" fill="#4F46E5"/>
  
  <!-- Network/API Icon -->
  <g transform="translate(32, 32)">
    <!-- Central Node -->
    <circle cx="32" cy="32" r="8" fill="white"/>
    
    <!-- Top Node -->
    <circle cx="32" cy="8" r="5" fill="#10B981"/>
    <line x1="32" y1="13" x2="32" y2="24" stroke="white" stroke-width="2"/>
    
    <!-- Right Node -->
    <circle cx="56" cy="32" r="5" fill="#10B981"/>
    <line x1="40" y1="32" x2="32" y2="32" stroke="white" stroke-width="2"/>
    
    <!-- Bottom Node -->
    <circle cx="32" cy="56" r="5" fill="#10B981"/>
    <line x1="32" y1="40" x2="32" y2="51" stroke="white" stroke-width="2"/>
    
    <!-- Left Node -->
    <circle cx="8" cy="32" r="5" fill="#10B981"/>
    <line x1="13" y1="32" x2="24" y2="32" stroke="white" stroke-width="2"/>
  </g>
  
  <!-- Badge/Pro indicator -->
  <circle cx="96" cy="32" r="16" fill="#EF4444"/>
  <text x="96" y="37" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="white" text-anchor="middle">P</text>
</svg>
`;

const sizes = [16, 32, 48, 128];
const publicDir = path.join(__dirname, '..', 'public');

// Create SVG files for each size
sizes.forEach(size => {
  const svgContent = createIconSVG(size);
  const filename = `icon${size}.svg`;
  const filepath = path.join(publicDir, filename);
  
  fs.writeFileSync(filepath, svgContent);
  console.log(`Created ${filename}`);
});

console.log('\nSVG icons created successfully!');
console.log('Note: For production, convert these to PNG using an online tool or image editor.');
console.log('Recommended: https://svgtopng.com/ or use ImageMagick/Sharp');
