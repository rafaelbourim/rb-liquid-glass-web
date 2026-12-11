/* RB analytic optical renderer. Continuous subpixel sampling along the normals of a rounded rectangle. */
(() => {
  'use strict';
  const VS='attribute vec2 p; void main(){gl_Position=vec4(p,0.,1.);}';
  const FS=`
  precision highp float;
  uniform sampler2D source;
  uniform vec2 viewport,lens,stage,offset;
  uniform float radius,bezel,bend,magnify,spectrum;
  vec4 trace(vec2 pixel){
    vec2 p=pixel-lens*.5;
    vec2 q=abs(p)-(lens*.5-radius);
    vec2 outside=max(q,0.);
    float lengthOutside=length(outside);
    float d=lengthOutside+min(max(q.x,q.y),0.)-radius;
    vec2 outward=lengthOutside>.0001?outside/lengthOutside*sign(p):(q.x>q.y?vec2(sign(p.x),0.):vec2(0.,sign(p.y)));
    // Circular cross-section of the bevel. Apply spectral residuals only on that curved surface.
    float t=clamp(-d/bezel,0.,1.);
    float edge=1.-sqrt((2.-t)*t);
    vec2 r=-outward*edge*bend;
    vec2 uv=(offset+pixel+p*(1./magnify-1.)+r)/stage;
    vec2 delta=r*spectrum/stage;
    vec3 color=texture2D(source,uv).rgb;
    if(edge>.00001){
      color.r=texture2D(source,uv+delta).r;
      color.b=texture2D(source,uv-delta).b;
    }
    float rim=smoothstep(-1.3,.15,d)*pow(abs(outward.y),3.)*.17;
    return vec4(mix(color,vec3(.88,.84,.77),rim),1.);
  }
  void main(){
    vec2 pixel=vec2(gl_FragCoord.x,viewport.y-gl_FragCoord.y)*lens/viewport;
    vec2 sub=.25*lens/viewport;
    gl_FragColor=.25*(trace(pixel+sub)+trace(pixel-sub)+trace(pixel+vec2(sub.x,-sub.y))+trace(pixel+vec2(-sub.x,sub.y)));
  }`;
  window.createRbOptics=(panel,field,onFault)=>{
    const canvas=document.createElement('canvas');
    if(matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)').matches)return null;
    let output=canvas;
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
    let gpu=!!gl&&!!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision;
    const uv={};
    if(gpu){
    const shader=(type,source)=>{
      const s=gl.createShader(type);
      gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null;}
      return s;
    };
    const v=shader(gl.VERTEX_SHADER,VS),f=shader(gl.FRAGMENT_SHADER,FS);
    if(!v||!f)gpu=false;
    if(gpu){
    const program=gl.createProgram();
    gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))gpu=false;
    if(gpu){
    gl.useProgram(program);gl.deleteShader(v);gl.deleteShader(f);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    for(const n of ['viewport','lens','stage','offset','radius','bezel','bend','magnify','spectrum'])uv[n]=gl.getUniformLocation(program,n);
    const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    }}}
    if(!gpu)output=document.createElement('canvas');
    const cpu=gpu?null:output.getContext('2d',{alpha:false});
    if(!gpu&&!cpu)return null;
    const base=document.createElement('canvas'), composing=document.createElement('canvas');
    const bx=base.getContext('2d'), cx=composing.getContext('2d',{willReadFrequently:!gpu});
    if(!bx||!cx)return null;
    const svg=field.querySelector('svg'), starts=[...field.querySelectorAll('i')].map(node=>({node}));
    let strength=0, token=0, ready=false, dead=false, stageKey='', last=0, inView=true, lookup=false, sourceData=null, dest=null;
    let geo=null;
    output.className='analytic-lens';output.setAttribute('aria-hidden','true');panel.prepend(output);
    const deactivate=()=>{output.hidden=true;delete panel.dataset.optics;lookup=false;};
    const fault=()=>{if(dead)return;dead=true;deactivate();cancelAnimationFrame(tick);observer.disconnect();intersection?.disconnect();onFault();};
    output.addEventListener('webglcontextlost',e=>{e.preventDefault();fault();});
    const visualScale=()=>Math.max(2.4,Math.min(4,(devicePixelRatio||1)*(window.visualViewport?.scale||1)));
    const sampleCpu=()=>{
      const g=geo,w=output.width,h=output.height,tw=composing.width,th=composing.height;
      const src=sourceData.data;
      if(!dest||dest.width!==w||dest.height!==h)dest=cpu.createImageData(w,h);
      const out=dest.data,bx=tw/g.w,by=th/g.h,px=g.pw/w,py=g.ph/h,hw=g.pw*.5,hh=g.ph*.5;
      const r=g.radius,bend=63*strength,zoomK=1/(1+.22*strength)-1,spectrum=.034;
      const bilinear=(x,y,c)=>{
        x=Math.max(0,Math.min(tw-1.001,x));y=Math.max(0,Math.min(th-1.001,y));
        const u=x|0,v=y|0,fx=x-u,fy=y-v,i=(v*tw+u)*4+c,j=i+tw*4;
        return (src[i]*(1-fx)+src[i+4]*fx)*(1-fy)+(src[j]*(1-fx)+src[j+4]*fx)*fy;
      };
      for(let iy=0,k=0;iy<h;iy++){
        const y=(iy+.5)*py, dy=y-hh, abY=Math.abs(dy),sgY=Math.sign(dy),qy=abY-hh+r;
        for(let ix=0;ix<w;ix++,k+=4){
          const x=(ix+.5)*px,dx=x-hw,qx=Math.abs(dx)-hw+r;
          const ox=Math.max(qx,0),oy=Math.max(qy,0),len=Math.hypot(ox,oy);
          const d=len+Math.min(Math.max(qx,qy),0)-r;
          let nx=0,ny=0;
          if(len>.0001){nx=ox/len*Math.sign(dx);ny=oy/len*sgY;}
          else if(qx>qy)nx=Math.sign(dx);else ny=sgY;
          const t=Math.max(0,Math.min(1,-d/36)),e=bend*(1-Math.sqrt((2-t)*t));
          const rx=-nx*e,ry=-ny*e,u=(g.x+x+dx*zoomK+rx)*bx-.5,v=(g.y+y+dy*zoomK+ry)*by-.5;
          const ru=rx*bx*spectrum,rv=ry*by*spectrum;
          const z=Math.max(0,Math.min(1,(d+1.3)/1.45)),light=z*z*(3-2*z)*Math.abs(ny)**3*.17;
          out[k]=bilinear(u+ru,v+rv,0)*(1-light)+224*light;
          out[k+1]=bilinear(u,v,1)*(1-light)+214*light;
          out[k+2]=bilinear(u-ru,v-rv,2)*(1-light)+196*light;out[k+3]=255;
        }
      }
      cpu.putImageData(dest,0,0);
    };
    const draw=(stars)=>{
      if(!ready||dead||!strength||!geo)return;
      const g=geo;
      if(stars||!lookup){
        cx.drawImage(base,0,0,g.w,g.h);
        if(starts.length){
          cx.fillStyle='#e6ca9c';
          // Sample the same live DOM stars only when refreshing the displayed image.
          for(const {node} of starts){
            const width=parseFloat(node.style.width), originX=parseFloat(node.style.left)*g.w/100,originY=parseFloat(node.style.top)*g.h/100;
            const css=getComputedStyle(node);let x=originX,y=originY;
            if(css.transform!=='none'){const m=new DOMMatrixReadOnly(css.transform);x+=m.e;y+=m.f;}
            cx.globalAlpha=Number(css.opacity);cx.beginPath();cx.arc(x+width/2,y+width/2,width/2,0,Math.PI*2);cx.fill();
          }
          cx.globalAlpha=1;
        }
        if(gpu){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,composing);
        if(gl.getError()!==gl.NO_ERROR){fault();return;}}else{sourceData=cx.getImageData(0,0,composing.width,composing.height);}
        lookup=true;
      }
      if(gpu){
      gl.viewport(0,0,output.width,output.height);
      gl.uniform2f(uv.viewport,output.width,output.height);
      gl.uniform2f(uv.lens,g.pw,g.ph);gl.uniform2f(uv.stage,g.w,g.h);gl.uniform2f(uv.offset,g.x,g.y);
      gl.uniform1f(uv.radius,g.radius);gl.uniform1f(uv.bezel,36);
      gl.uniform1f(uv.bend,63*strength);gl.uniform1f(uv.magnify,1+.22*strength);gl.uniform1f(uv.spectrum,.034);
      gl.drawArrays(gl.TRIANGLES,0,3);
      }else sampleCpu();
      output.hidden=false;panel.dataset.optics=gpu?'analytic-webgl':'analytic-canvas';
    };
    const prepare=()=>{
      if(dead||!strength)return;
      const r=panel.getBoundingClientRect(),b=field.getBoundingClientRect(),scale=visualScale();
      if(!r.width||!b.width)return;
      const d=Math.min(scale,2048/b.width,1536/b.height);
      geo={pw:r.width,ph:r.height,w:b.width,h:b.height,x:r.left-b.left,y:r.top-b.top,radius:parseFloat(getComputedStyle(panel).borderTopLeftRadius)};
      const os=gpu?d:Math.min(d,Math.max(1.5,(devicePixelRatio||1)),Math.sqrt(680000/(r.width*r.height)));
      const outW=Math.round(r.width*os),outH=Math.round(r.height*os);
      if (output.width!==outW||output.height!==outH){output.width=outW;output.height=outH;}
      const key=[b.width,b.height,d,getComputedStyle(svg).opacity].join('|');
      if(stageKey===key){draw(false);return;}
      stageKey=key;ready=false;lookup=false;
      const id=++token, opaque=getComputedStyle(svg).opacity;
      const image=new Image();
      image.onload=()=>{
        if(id!==token||dead)return;
        base.width=composing.width=Math.round(b.width*d);base.height=composing.height=Math.round(b.height*d);
        bx.setTransform(d,0,0,d,0,0);cx.setTransform(d,0,0,d,0,0);
        bx.fillStyle='#0d0c0b';bx.fillRect(0,0,b.width,b.height);
        const mx=b.width*.74,my=b.height*.55;
        bx.save();bx.translate(mx,my);bx.scale(Math.SQRT2*Math.max(mx,b.width-mx),Math.SQRT2*Math.max(my,b.height-my));
        const grad=bx.createRadialGradient(0,0,0,0,0,.64);
        grad.addColorStop(0,'rgba(128,104,70,0.26667)');grad.addColorStop(1,'rgba(128,104,70,0)');
        bx.fillStyle=grad;bx.fillRect(-1,-1,2,2);bx.restore();
        bx.globalAlpha=Number(opaque);bx.drawImage(image,0,0,b.width,b.height);bx.globalAlpha=1;
        ready=true;draw(true);
      };
      image.onerror=fault;
      const copy=svg.cloneNode(true);copy.setAttribute('width',String(Math.round(b.width*d)));copy.setAttribute('height',String(Math.round(b.height*d)));
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy));
    };
    let tick=0;
    const animate=now=>{
      if(dead)return;
      if(inView&&!document.hidden&&strength&&Math.abs(now-last)>=(gpu?90:230)&&!matchMedia('(prefers-reduced-motion:reduce)').matches){last=now;draw(true);}
      tick=requestAnimationFrame(animate);
    };
    const intersection=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;}):null;intersection?.observe(panel);
    const observer=new ResizeObserver(prepare);observer.observe(panel);observer.observe(field);window.visualViewport?.addEventListener('resize',prepare);
    output.hidden=true;tick=requestAnimationFrame(animate);
    return {render(fraction){if(dead)return false;strength=fraction;if(!strength){deactivate();return true;}prepare();return true;}};
  };
})();
