(() => {
  const byId = id => document.getElementById(id);
  const viewer=byId('reader'), sheet=byId('sheet'), box=sheet.parentElement;
  if (typeof viewer.showModal !== 'function') return;
  const prev=byId('prev-page'), next=byId('next-page'), zoom=byId('zoom');
  let page=1, book, count, last;
  function fit(big) {
    sheet.classList.toggle('expanded',big);
    zoom.textContent=big?'Zoom out':'Zoom in';
    zoom.setAttribute('aria-pressed',String(big));
    box.scrollTop=0; box.scrollLeft=0;
  }
  function show(n) {
    page=Math.max(1,Math.min(n,count));
    const pageText='Page '+page+' of '+count;
    byId('counter').textContent=pageText;
    prev.disabled=page===1; next.disabled=page===count;
    byId('sheet-error').hidden=true;
    sheet.hidden=false;
    sheet.alt=book.dataset.name+', '+pageText+'. Use Open PDF for selectable text and links.';
    sheet.src='./pages/'+book.dataset.reader+'-'+page+'.webp';
    box.scrollTop=0; box.scrollLeft=0;
  }
  sheet.addEventListener('error',()=>{sheet.hidden=true;byId('sheet-error').hidden=false});
  document.querySelectorAll('a[data-reader]').forEach(a=>a.addEventListener('click',e=>{
    if (e.ctrlKey||e.shiftKey||e.altKey||e.metaKey) return;
    e.preventDefault();
    book=a; count=Number(a.dataset.count);
    byId('reader-title').textContent=a.dataset.name;
    byId('reader-pdf').href=a.href;
    last=document.body.style.overflow; document.body.style.overflow='hidden';
    viewer.showModal(); fit(false); show(1);
  }));
  function toggle(){fit(!sheet.classList.contains('expanded'))}
  zoom.addEventListener('click',toggle);
  sheet.addEventListener('click',toggle);
  prev.addEventListener('click',()=>show(page-1));
  next.addEventListener('click',()=>show(page+1));
  byId('reader-close').addEventListener('click',()=>viewer.close());
  viewer.addEventListener('close',()=>{document.body.style.overflow=last;book.focus({preventScroll:true})});
  viewer.addEventListener('keydown',e=>{
    if (e.key==='ArrowRight'||e.key==='ArrowLeft') {
      e.preventDefault(); show(page+(e.key==='ArrowRight'?1:-1));
    }
  });
  viewer.addEventListener('click',e=>{
    if(e.target!==viewer) return;
    const rect=viewer.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom) viewer.close();
  });
})();
