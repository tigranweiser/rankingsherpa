(()=>{
 const input=document.getElementById('guide-search');
 if(input){
  const sections=[...document.querySelectorAll('.shelf')];
  const cards=[...document.querySelectorAll('[data-guide]')];
  const empty=document.querySelector('.empty-search');
  const status=document.querySelector('.match');
  const normalized=s=>s.toLowerCase().replace(/[\u2019']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const data=cards.map(item=>normalized(item.innerText+' '+item.dataset.guide));
  function filter(){
   const query=normalized(input.value);
   document.querySelector('.library').classList.toggle('filtered',!!query);
   let count=0;
   cards.forEach((card,i)=>{
    const matches=query.split(' ').every(word=>data[i].includes(word));
    card.hidden=!matches;if(matches)++count;
   });
   sections.forEach(s=>s.hidden=!s.querySelector('.shelf-item:not([hidden])'));
   empty.hidden=count>0;
   status.hidden=!query;
   status.textContent=query?count+(count===1?' guide':' guides')+' found':'';
  }
  input.parentElement.hidden=false;
  input.addEventListener('input',filter);
  empty.querySelector('button').addEventListener('click',()=>{input.value='';filter();input.focus()});
  document.querySelectorAll('.library-tools nav a').forEach(l=>l.addEventListener('click',()=>{input.value='';filter()}));
  window.addEventListener('pageshow',filter);filter();
 }
 const jump=document.querySelector('.toc-small');
 if(jump){
  jump.querySelectorAll('a').forEach(l=>l.addEventListener('click',()=>jump.open=false));
  const links=[...document.querySelectorAll('.contents li a')];
  const heads=links.map(l=>document.getElementById(l.hash.substring(1)));
  function mark(){
   const k=heads.filter(h=>h.getBoundingClientRect().top<=window.innerHeight*.26).length-1;
   links.forEach((l,i)=>{if(i===k)l.setAttribute('aria-current','location');else l.removeAttribute('aria-current')});
  }
  if('IntersectionObserver' in window){
   const watch=new IntersectionObserver(mark,{rootMargin:'-25% 0px -74% 0px'});
   heads.forEach(h=>watch.observe(h));
  }
  mark();
 }
})();
