/**
 * chucky-runner.js — Chucky corriendo en el pie de página.
 * Solo se reproduce mientras el pie está a la vista (IntersectionObserver).
 */
/**
 * initChucky — Chucky corriendo en el footer.
 * ─ Chrome / Edge / Firefox / Android: reproducen Chucky_Runner.webm, que trae
 *   transparencia real (VP9 con canal alfa) → se muestra el <video> directo.
 * ─ Safari en Mac y cualquier navegador de iPhone/iPad (todos usan WebKit):
 *   no muestran la transparencia del WebM, así que usan Chucky_Runner.mp4.
 *   Ese MP4 trae el COLOR en la mitad de arriba y la MÁSCARA de transparencia
 *   (blanco = visible, negro = transparente) en la mitad de abajo. Cada frame
 *   se dibuja en un <canvas> combinando ambas mitades: mismo recorte exacto
 *   que en Chrome, sin halos de color en los bordes.
 */
export function initChucky(){
  const video=document.getElementById('chuckyVideo');
  const canvas=document.getElementById('chuckyCanvas');
  const footer=document.getElementById('siteFooter');
  if(!video||!canvas||!footer)return;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});

  // WebKit de Apple: se quita el <source> WebM para que tome el MP4
  const ua=navigator.userAgent||'';
  const isAppleWebKit=/iPad|iPhone|iPod/.test(ua)
    ||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
    ||(/Safari\//.test(ua)&&!/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS|Android/.test(ua));
  if(isAppleWebKit){
    const webm=video.querySelector('source[type="video/webm"]');
    if(webm)webm.remove();
  }

  const MAX_H=Math.round(180*Math.min(window.devicePixelRatio||1,2));
  const buf=document.createElement('canvas');          // lienzo auxiliar (color + máscara)
  const bctx=buf.getContext('2d',{willReadFrequently:true});
  let running=false;
  let mode=null;        // null (sin decidir) | 'video' | 'stack' | 'off'

  const usesMp4=()=>/\.mp4(\?|#|$)/i.test(video.currentSrc||'');
  function show(el){el.style.opacity='1';el.classList.add('running');}
  function hide(el){el.style.opacity='0';el.classList.remove('running');}

  /** Decide el modo con el primer frame (una sola vez) */
  function decideMode(){
    if(!usesMp4()){mode='video';return;}
    const vw=video.videoWidth,vh=video.videoHeight;
    if(!vw||!vh)return;                                // aún sin dimensiones: reintenta
    const half=vh/2;
    const h=Math.min(Math.round(half),MAX_H);
    canvas.height=h;canvas.width=Math.round(vw*h/half);
    buf.width=canvas.width;buf.height=h*2;
    try{bctx.drawImage(video,0,0,buf.width,buf.height);bctx.getImageData(0,0,1,1);}
    catch(err){mode='off';return;}                     // lienzo bloqueado: mejor ocultar
    mode='stack';
  }

  /** Une color (mitad superior) + máscara (mitad inferior) en el canvas visible */
  function stackFrame(){
    const w=canvas.width,h=canvas.height;
    bctx.drawImage(video,0,0,w,h*2);
    let top,bot;
    try{top=bctx.getImageData(0,0,w,h);bot=bctx.getImageData(0,h,w,h).data;}
    catch(err){mode='off';applyMode();return;}
    const d=top.data;
    for(let i=3;i<d.length;i+=4)d[i]=bot[i-3];         // alfa = brillo de la máscara
    ctx.putImageData(top,0,0);
  }

  function applyMode(){
    if(!running)return;
    if(mode==='video'){video.classList.remove('is-source');hide(canvas);show(video);}
    else if(mode==='stack'){video.classList.add('is-source');video.style.opacity='';video.classList.remove('running');show(canvas);}
    else if(mode==='off'){video.classList.remove('is-source');hide(video);hide(canvas);}
  }

  function schedule(){
    if(!running)return;
    if(typeof video.requestVideoFrameCallback==='function')video.requestVideoFrameCallback(loop);
    else requestAnimationFrame(loop);
  }

  function loop(){
    if(!running)return;
    if(video.readyState>=2){
      if(mode===null){decideMode();applyMode();}
      if(mode==='stack')stackFrame();
      if(mode==='video'||mode==='off')return;          // ya no hace falta el lienzo
    }
    schedule();
  }

  let loaded=false;
  const obs=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting&&!running){
        running=true;
        if(!loaded){video.load();loaded=true;}
        video.play().then(()=>{
          if(mode===null||mode==='stack')schedule();
          applyMode();
        }).catch(()=>{running=false;});
      }else if(!e.isIntersecting&&running){
        running=false;
        video.pause();
        video.classList.remove('is-source');
        hide(video);hide(canvas);
      }
    });
  },{threshold:0.3});
  obs.observe(footer);
}
