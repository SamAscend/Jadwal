// cat.js (module)
// Membuat elemen animasi kucing ke #catMount
const mount = document.getElementById('catMount');

function createCat() {
  const wrap = document.createElement('div');
  wrap.className = 'cat-wrap';

  // one playful cat using SVG and CSS animation
  wrap.innerHTML = `
    <div style="position:relative; height:140px; width:100%;">
      <svg id="cuteCat" viewBox="0 0 200 80" style="position:absolute; left:0; bottom:0; width:200px; height:140px; will-change: transform;">
        <!-- body -->
        <g transform="translate(0,0)">
          <ellipse cx="60" cy="48" rx="34" ry="22" fill="#fff" fill-opacity="0.95" stroke="rgba(0,0,0,0.06)"/>
          <!-- head -->
          <circle cx="108" cy="30" r="16" fill="#fff" fill-opacity="0.98"/>
          <!-- ears -->
          <polygon points="96,16 100,6 88,18" fill="#fff"/>
          <polygon points="120,16 124,6 132,18" fill="#fff"/>
          <!-- eyes -->
          <circle cx="102" cy="28" r="2.2" fill="#111"/>
          <circle cx="114" cy="28" r="2.2" fill="#111"/>
          <!-- tail -->
          <path d="M22 42 q -10 -6 -4 -14 q 8 -8 18 -2" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" stroke-opacity="0.95"/>
        </g>
      </svg>

      <div class="cat-shadow" style="left:20px; width:60px; opacity:0.6;"></div>
    </div>
  `;

  mount.appendChild(wrap);

  // CSS animation via JS so we keep file self-contained
  const style = document.createElement('style');
  style.textContent = `
    @keyframes catJump {
      0% { transform: translateX(0) translateY(0) rotate(0); }
      20% { transform: translateX(20vw) translateY(-60px) rotate(-6deg); }
      40% { transform: translateX(42vw) translateY(0) rotate(4deg); }
      60% { transform: translateX(62vw) translateY(-80px) rotate(-4deg); }
      80% { transform: translateX(84vw) translateY(0) rotate(3deg); }
      100% { transform: translateX(100vw) translateY(0) rotate(0); }
    }

    @keyframes shadowScale {
      0% { transform: scale(1); opacity:0.6; }
      20% { transform: scale(0.65); opacity:0.4; }
      40% { transform: scale(1); opacity:0.6; }
      60% { transform: scale(0.6); opacity:0.35; }
      80% { transform: scale(1); opacity:0.6; }
      100% { transform: scale(1); opacity:0.6; }
    }

    #cuteCat {
      animation: catJump 9s cubic-bezier(.22,.9,.3,1) infinite;
      will-change: transform;
      filter: drop-shadow(0 4px 8px rgba(0,0,0,0.45));
    }
    .cat-shadow {
      animation: shadowScale 9s cubic-bezier(.22,.9,.3,1) infinite;
    }
  `;
  document.head.appendChild(style);
}

// create two cats with slight offset to be extra cute
createCat();
setTimeout(createCat, 3500);
