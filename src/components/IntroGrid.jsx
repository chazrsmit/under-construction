import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { compositionProjects } from './compositionData';
import { indexColors } from './indexColors';
import { gridIntroSettings as settings } from './introGridSettings';
import './intro-grid.css';

export default function IntroGrid({ onComplete, delay = 0 }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d');
    if (!ctx) { onComplete(); return; }
    const textures = compositionProjects.filter(p => p.indexImage).map(p => {
      const img = new Image();
      img.src = `${import.meta.env.BASE_URL}images/${p.indexImage}`;
      return img;
    });
    let frame, width, height, cells = [], start;
    const clamp = n => Math.max(0, Math.min(1, n));
    const smooth = n => { n = clamp(n); return n*n*(3-2*n); };
    const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    function resize() {
      width = el.clientWidth; height = el.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(width*dpr); el.height = Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const columns = width < 768 ? settings.mobileColumns : settings.desktopColumns;
      const step = width / columns;
      const rows = Math.max(1, Math.round(height / step));
      cells = Array.from({length: columns*rows}, (_, i) => {
        const col = i%columns, row = Math.floor(i/columns);
        return { x:(col+.5)*step, y:(row+.5)*height/rows,
          wave:(col/Math.max(1,columns-1)+(1-row/Math.max(1,rows-1)))/2,
          size:settings.tileSize, color:indexColors[i%indexColors.length],
          texture:rand(i+19)<settings.textureRatio ? textures[i%textures.length] : null,
          kind:i%4, seed:rand(i+30) };
      });
    }
    function draw(now) {
      if (start === undefined) start = now;
      const t = (now-start-delay)/settings.duration;
      ctx.clearRect(0,0,width,height);
      if (t < 0) { frame = requestAnimationFrame(draw); return; }
      for (const c of cells) {
        const appear = smooth((t-c.wave*.24)/.16);
        const disappear = smooth((t-.55-c.wave*.20)/.22);
        const alpha = appear*(1-disappear);
        if (alpha<=0) continue;
        const s = c.size;
        ctx.save(); ctx.globalAlpha=alpha*(.78+.22*Math.sin(t*9+c.seed*6.28));
        ctx.translate(c.x,c.y);
        ctx.fillStyle=c.color; ctx.fillRect(-s/2,-s/2,s,s);
        if(c.texture?.complete && c.texture.naturalWidth) {
          const im=c.texture, crop=Math.min(im.naturalWidth,im.naturalHeight);
          ctx.drawImage(im,(im.naturalWidth-crop)/2,(im.naturalHeight-crop)/2,crop,crop,-s/2,-s/2,s,s);
        }
        if(c.kind!==0) {
          ctx.beginPath(); ctx.arc(0,0,s*.27,0,Math.PI*2);
          ctx.strokeStyle=c.kind===1?'#fefefe':'#383838'; ctx.lineWidth=.8;
          if(c.kind===3){ctx.fillStyle='#fefefe';ctx.fill();} else ctx.stroke();
        }
        ctx.restore();
      }
      if(t<1) frame=requestAnimationFrame(draw); else onComplete();
    }
    resize(); window.addEventListener('resize',resize);
    frame=requestAnimationFrame(draw);
    return () => {cancelAnimationFrame(frame);window.removeEventListener('resize',resize);};
  }, [onComplete, delay]);
  return createPortal(<div className="grid-intro-overlay" aria-hidden="true"><canvas ref={canvas}/></div>, document.body);
}
