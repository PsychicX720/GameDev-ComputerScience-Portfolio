/* Content is rendered as text, never as executable HTML. */
(() => {
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function safeURL(value, image = false) {
    if (!value || /[\\\x00-\x1f]/.test(value)) return null;
    try {
      const url = new URL(value, document.baseURI);
      if (!['https:', 'http:'].includes(url.protocol)) return null;
      if (image && url.origin !== location.origin && url.protocol !== 'https:') return null;
      return url.href;
    } catch { return null; }
  }
  function videoURL(value) {
    try {
      const u = new URL(value);
      if (u.protocol !== 'https:') return null;
      let id;
      if (u.hostname === 'youtu.be') id = u.pathname.slice(1);
      else if (['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)) {
        id = u.pathname === '/watch' ? u.searchParams.get('v') : u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1];
      }
      return /^[\w-]{11}$/.test(id || '') ? 'https://www.youtube-nocookie.com/embed/' + id : null;
    } catch { return null; }
  }
  function paragraphs(parent, value) {
    for (const p of (value || '').split(/\n\s*\n/).filter(Boolean)) parent.append(el('p', '', p));
  }
  function picture(data) {
    const src = safeURL(data?.image, true);
    if (!src) return null;
    const img = el('img', 'clickable-image');
    img.src = src; img.alt = data.alt || ''; img.loading = 'lazy';
    img.tabIndex = 0; img.setAttribute('role','button');
    img.setAttribute('aria-label', 'Enlarge ' + (data.alt || 'project image'));
    return img;
  }
  function card(p) {
    const technical = p.category === 'technical';
    const article = el('article', technical ? 'project-card' : 'featured-card');
    const cover = picture(p.cover);
    if (cover) { const hero = el('div', 'project-hero'); hero.append(cover); article.append(hero); }
    const body = technical ? article : el('div','featured-content');
    body.append(el('h3','',p.title));
    if (p.type) body.append(el('p','project-type',p.type));
    paragraphs(body,p.description);
    if (p.details?.length) {
      const details=el('div','project-details');
      for (const d of p.details) {const row=el('div'); row.append(el('span','detail-label',d.label + ': '),document.createTextNode(d.value)); details.append(row);}
      body.append(details);
    }
    if (p.gallery?.length) {
      if (p.galleryTitle) body.append(el('h4','gallery-title',p.galleryTitle));
      const gallery=el('div','gallery' + (p.gallery.length === 2 ? ' two-images' : ''));
      for (const g of p.gallery) {const img=picture(g); if(!img) continue; const item=el('div','gallery-item'); item.append(img); if(g.caption) item.append(el('div','image-caption',g.caption)); gallery.append(item);}
      body.append(gallery);
    }
    const video=videoURL(p.video);
    if(video) {const frame=el('iframe'); frame.src=video; frame.title=p.title + ' gameplay video'; frame.loading='lazy'; frame.allowFullscreen=true; frame.referrerPolicy='strict-origin-when-cross-origin'; frame.style.cssText='width:100%;aspect-ratio:16/9;border:0;margin-top:24px'; body.append(frame);}
    if(p.technology) body.append(el('div','technology',p.technology));
    for(const l of p.links || []) {const url=safeURL(l.url); if(!url) continue; const a=el('a','button',l.label); a.href=url; a.style.margin='8px'; body.append(a);}
    if(!technical) article.append(body);
    return article;
  }
  async function render() {
    const response=await fetch('content/portfolio.json',{cache:'no-cache'});
    if(!response.ok) throw new Error('Content unavailable');
    const data=await response.json();
    if(!Array.isArray(data.projects)||!Array.isArray(data.skills)) throw new Error('Invalid portfolio data');
    const containers={featured:document.createDocumentFragment(),technical:document.createDocumentFragment(),shipped:document.createDocumentFragment()};
    for(const p of [...data.projects].sort((a,b)=>Number(a.order)-Number(b.order))) if(containers[p.category]) containers[p.category].append(card(p));
    document.querySelector('.featured-projects').replaceChildren(containers.featured);
    document.querySelector('.project-grid').replaceChildren(containers.technical);
    if(containers.shipped.childElementCount) {
      const section=el('section'); section.id='shipped'; const wrap=el('div','container'); const heading=el('div','section-heading'); heading.append(el('h2','','Shipped Games')); const cards=el('div','featured-projects'); cards.append(containers.shipped); wrap.append(heading,cards); section.append(wrap); document.querySelector('#projects').before(section);
      const link=el('a','','Shipped'); link.href='#shipped'; document.querySelector('.nav-links').append(link);
    }
    for(const [selector,key] of [['.hero h1','name'],['.nav-name','name'],['.hero h2','subtitle'],['.hero p','intro'],['#contact .section-heading p','contactText'],['footer','footer']]) document.querySelector(selector).textContent=data[key] || '';
    const about=el('div'); paragraphs(about,data.about); document.querySelector('.about-card').replaceChildren(...about.childNodes);
    const portraitURL = safeURL(data.aboutPhoto, true);
    if (portraitURL) {
      const frame = el('div', 'about-portrait');
      frame.style.cssText = 'width:140px;height:140px;margin:28px auto 0;border-radius:50%;overflow:hidden;border:2px solid var(--accent);position:relative';
      const portrait = el('img');
      let crop = {};
      try { crop = JSON.parse(data.aboutPhotoCrop || '{}') || {}; } catch { /* Use default framing. */ }
      const horizontal = Math.min(100, Math.max(0, Number(crop.x ?? 50) || 0));
      const zoom = Math.min(3, Math.max(1, Number(crop.zoom ?? data.aboutPhotoZoom) || 2));
      const position = Math.min(100, Math.max(0, Number(crop.y ?? data.aboutPhotoPosition ?? 20) || 0));
      portrait.src = portraitURL;
      portrait.alt = data.aboutPhotoAlt || ('Portrait of ' + data.name);
      portrait.width = 140; portrait.height = 140;
      portrait.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover;object-position:' + horizontal + '% ' + position + '%;transform:scale(' + zoom + ');transform-origin:' + horizontal + '% ' + position + '%';
      portrait.addEventListener('error', () => frame.remove());
      frame.append(portrait);
      document.querySelector('.about-card').append(frame);
    }
    document.querySelector('.skills-grid').replaceChildren(...data.skills.map(s=>el('div','skill',s)));
    const contact=document.querySelector('#contact .button'); contact.textContent=data.contactLabel || 'Email Me';
    contact.href='mailto:' + encodeURIComponent(data.email || '').replace(/%40/g,'@');
    document.documentElement.dataset.cmsLoaded='true';
  }
  let previous;
  function open(img) {previous=img; const box=document.querySelector('#lightbox'); const full=document.querySelector('#lightbox-image'); full.src=img.src; full.alt=img.alt; box.classList.add('active'); box.setAttribute('aria-hidden','false'); document.querySelector('#lightbox-close').focus();}
  document.addEventListener('click',e=>{if(e.target.matches('.clickable-image')) open(e.target);});
  document.addEventListener('keydown',e=>{
    if(e.target.matches('.clickable-image') && ['Enter',' '].includes(e.key)){e.preventDefault();open(e.target);}
    if(document.querySelector('#lightbox').classList.contains('active') && e.key==='Tab'){e.preventDefault();document.querySelector('#lightbox-close').focus();}
    if(e.key==='Escape') previous?.focus();
  });
  document.querySelector('#lightbox-close').addEventListener('click',()=>previous?.focus());
  render().catch(error=>{console.error(error); const warning=el('p','','Updated content could not be loaded. Showing the original portfolio; please refresh.'); warning.setAttribute('role','status'); document.querySelector('header').after(warning);});
})();
