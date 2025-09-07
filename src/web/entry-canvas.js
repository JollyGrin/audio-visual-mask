// Simplified 2D Canvas renderer for better compatibility
let canvas, ctx;
let maskImage;
let initData;

function init() {
  initData = window.__INIT__;
  if (!initData) {
    console.error('No init data provided');
    return;
  }

  const { width, height, maskDataUrl } = initData;

  // Create canvas
  canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  document.body.appendChild(canvas);
  
  ctx = canvas.getContext('2d');
  
  // Load mask image
  maskImage = new Image();
  maskImage.onload = () => {
    console.log('Mask loaded successfully');
    window.__MASK_LOADED__ = true;
  };
  maskImage.onerror = (err) => {
    console.error('Failed to load mask:', err);
    window.__MASK_LOADED__ = false;
  };
  maskImage.src = maskDataUrl;
}

window.renderFrame = function(frameIndex) {
  if (!initData || !ctx) {
    console.error('Canvas not initialized');
    return '';
  }

  const { fps, features, width, height } = initData;
  const time = frameIndex / fps;
  
  // Get audio features for this frame
  const level = features.level[frameIndex] || 0;
  const bass = features.bass[frameIndex] || 0;
  const mid = features.mid[frameIndex] || 0;
  const treble = features.treble[frameIndex] || 0;
  const beat = features.beat[frameIndex] || 0;

  // Clear canvas
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, width, height);

  // Create audio-reactive gradient
  const gradient = ctx.createRadialGradient(
    width/2, height/2, 0,
    width/2, height/2, Math.max(width, height) * (0.3 + level * 0.4)
  );
  
  // Rainbow colors based on time and audio
  const hue1 = (time * 50 + bass * 100) % 360;
  const hue2 = (hue1 + 120 + mid * 60) % 360;
  const hue3 = (hue1 + 240 + treble * 30) % 360;
  
  gradient.addColorStop(0, `hsla(${hue1}, 80%, ${40 + level * 30}%, 1)`);
  gradient.addColorStop(0.5, `hsla(${hue2}, 80%, ${40 + mid * 30}%, 1)`);
  gradient.addColorStop(1, `hsla(${hue3}, 80%, ${40 + treble * 30}%, 0.5)`);

  // Save state
  ctx.save();

  // Apply mask if loaded
  if (maskImage && maskImage.complete) {
    // Create temporary canvas for masking
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const tempCtx = tempCanvas.getContext('2d');
    
    // Draw gradient on temp canvas
    tempCtx.fillStyle = gradient;
    tempCtx.fillRect(0, 0, width, height);
    
    // Add some animated circles for visual interest
    tempCtx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const angle = (time * 0.5 + i * Math.PI * 2 / 5);
      const radius = 100 + Math.sin(time * 2 + i) * 50;
      const x = width/2 + Math.cos(angle) * radius * (1 + bass);
      const y = height/2 + Math.sin(angle) * radius * (1 + mid);
      
      const circleGradient = tempCtx.createRadialGradient(x, y, 0, x, y, 50 + level * 50);
      circleGradient.addColorStop(0, `hsla(${(hue1 + i * 72) % 360}, 90%, 60%, ${0.5 + beat * 0.5})`);
      circleGradient.addColorStop(1, 'transparent');
      
      tempCtx.fillStyle = circleGradient;
      tempCtx.beginPath();
      tempCtx.arc(x, y, 50 + level * 50, 0, Math.PI * 2);
      tempCtx.fill();
    }
    
    // Apply mask - preserve aspect ratio
    tempCtx.globalCompositeOperation = 'destination-in';
    
    // Calculate proper dimensions to maintain aspect ratio
    const maskAspect = maskImage.width / maskImage.height;
    const canvasAspect = width / height;
    
    let drawWidth, drawHeight, drawX, drawY;
    
    if (maskAspect > canvasAspect) {
      // Mask is wider - fit to width
      drawWidth = width;
      drawHeight = width / maskAspect;
      drawX = 0;
      drawY = (height - drawHeight) / 2;
    } else {
      // Mask is taller - fit to height
      drawHeight = height;
      drawWidth = height * maskAspect;
      drawX = (width - drawWidth) / 2;
      drawY = 0;
    }
    
    tempCtx.drawImage(maskImage, drawX, drawY, drawWidth, drawHeight);
    
    // Draw masked result to main canvas
    ctx.drawImage(tempCanvas, 0, 0);
    
    // Add glow effect
    ctx.globalCompositeOperation = 'screen';
    ctx.filter = `blur(${10 + level * 20}px)`;
    ctx.globalAlpha = 0.3 + level * 0.2;
    ctx.drawImage(tempCanvas, 0, 0);
  } else {
    // No mask, just draw gradient
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();

  // Return as data URL
  return canvas.toDataURL('image/png');
};

// Initialize when ready
setTimeout(init, 100);