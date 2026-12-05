/* Render the turn over the real pages. Every strip samples the original PDF
   canvas; the tangent changes across the sheet as the free edge lifts. */
const duration = 900;
const stripCount = 96;
const mix = (a, b, t) => a + (b - a) * t;

export function captureLeaves(holder) {
  return Array.from(holder.children, image => ({ image, rect: image.getBoundingClientRect() }));
}

export function curlPages(stage, holder, before, after, forward, wide) {
  if (!before.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Rewind exactly the same physical turn when navigating back.
  const earlier = forward ? before : after;
  const later = forward ? after : before;
  const front = earlier.at(-1);
  const reverse = later[0];
  const left = earlier.length === 2 ? earlier[0] : null;
  const right = wide && later.length === 2 ? later[1] : later[0];
  const spread = wide && (earlier.length === 2 || later.length === 2);
  const landOnLeft = spread && (later.length === 2 || earlier.length === 2);
  const bounds = stage.getBoundingClientRect();
  const overlay = document.createElement('canvas');
  overlay.className = 'page-curl';
  overlay.setAttribute('aria-hidden', 'true');
  const ratio = Math.min(devicePixelRatio || 1, 1.5);
  overlay.width = Math.ceil(bounds.width * ratio);
  overlay.height = Math.ceil(bounds.height * ratio);
  const ctx = overlay.getContext('2d');
  if (!ctx) return;
  stage.parentElement.append(overlay);
  holder.style.visibility = 'hidden';
  const finish = () => {
    cancelAnimationFrame(frame);
    overlay.remove();
    holder.style.visibility = '';
  };
  function frameAt(t) {
    const lift = Math.sin(Math.PI * t);
    const w = mix(front.rect.width, reverse.rect.width, t);
    const h = mix(front.rect.height, reverse.rect.height, t);
    const spine = mix(front.rect.left, landOnLeft ? reverse.rect.right : reverse.rect.left, t) - bounds.left;
    const center = mix(front.rect.top + front.rect.height / 2, reverse.rect.top + reverse.rect.height / 2, t) - bounds.top;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, bounds.width, bounds.height);
    if (left) ctx.drawImage(left.image, spine-left.rect.width, center-left.rect.height/2, left.rect.width, left.rect.height);
    if (later.length === 2 || !spread) ctx.drawImage(right.image, spine, center-right.rect.height/2, right.rect.width, right.rect.height);

    // Integrate the local tangent along the paper. Project its height and
    // depth so the free corners trace an arc and the text follows the bow.
    let x = 0, z = 0;
    const columns = [{ x:spine, y:center-h/2, height:h }];
    for (let i=0; i<stripCount; i++) {
      const u = (i+.5)/stripCount;
      const angle = Math.PI*t + lift*(1.75*u - .62);
      x += w/stripCount * Math.cos(angle);
      z += w/stripCount * Math.sin(angle);
      const scale = 1 / (1 - .29*z/w);
      columns.push({
        x:spine+x*scale,
        y:center-h*scale/2 - lift*u*u*h*.052,
        height:h*scale,
        angle
      });
    }
    const edge = columns.at(-1).x;
    const shadowWidth = Math.max(1, w*.17*lift);
    const shadow = ctx.createLinearGradient(edge, 0, edge+shadowWidth, 0);
    shadow.addColorStop(0, `rgba(16,18,26,${.31*lift})`);
    shadow.addColorStop(1,'transparent');
    ctx.fillStyle=shadow;
    ctx.fillRect(edge,center-h/2,shadowWidth,h);

    for (let i=0; i<stripCount; i++) {
      const a=columns[i], b=columns[i+1];
      const dx=b.x-a.x;
      if (Math.abs(dx)<.015) continue;
      const back = dx<0;
      const texture=back ? reverse.image : front.image;
      const slice=texture.width/stripCount;
      const sx=(back ? stripCount-1-i : i)*slice;
      const start=back ? b : a, end=back ? a : b;
      const width=Math.abs(dx);
      ctx.save();
      ctx.translate(start.x,start.y);
      ctx.transform(1,(end.y-start.y)/width,0,1,0,0);
      // Subpixel overlap hides seams between adjacent texture samples.
      const paintWidth=width+.55;
      ctx.drawImage(texture,sx,0,slice,texture.height,0,0,paintWidth,start.height);
      const shade=lift*(.04+.28*Math.sin(b.angle)**2);
      ctx.fillStyle=`rgba(30,25,29,${shade})`;
      ctx.fillRect(0,0,paintWidth,start.height);
      ctx.restore();
    }
  }
  let frame=0;
  const start=performance.now();
  function tick(now) {
    const time=Math.min(1,(now-start)/duration);
    const eased=time*time*(3-2*time);
    frameAt(forward ? eased : 1-eased);
    if (time<1) frame=requestAnimationFrame(tick);
    else finish();
  }
  frameAt(forward ? 0 : 1);
  frame=requestAnimationFrame(tick);
  return finish;
}
