(() => {
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const store = (key,value) => {
    try {
      if(value===undefined) return localStorage.getItem(key);
      localStorage.setItem(key,value);
    } catch { /* The interface still works without persistent storage. */ }
  };
  const figures = [
    ['Feature space','Ruang fitur'],
    ['Neuron tracing','Pelacakan neuron'],
    ['Motion tracking','Pelacakan gerak']
  ];
  let fig = 0;
  let lang = 'en';
  const local = (english,indonesian) => lang==='id' ? indonesian : english;
  const menu=one('.menu'), nav=one('nav'), mode=one('.mode');
  const aria = (s,label) => one(s).setAttribute('aria-label',label);
  const figure = one('figure');
  function showFigure(step=0) {
    fig=(fig+step+figures.length)%figures.length;
    one('.figno').textContent = local('Fig. ','Gbr. ')+String(fig+1).padStart(2,'0');
    one('.figname').textContent = local(...figures[fig]);
    window.renderDiagram?.(fig);
  }
  one('.next').onclick=()=>showFigure(1);
  one('.prev').onclick=()=>showFigure(-1);
  let start;
  figure.addEventListener('touchstart',e=>{start=e.touches[0]}, {passive:true});
  figure.addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>45 && Math.abs(dx)>2*Math.abs(dy))showFigure(dx>0?-1:1);
    start=null;
  }, {passive:true});
  const strings=all('[data-id]').map(el=>[el,el.textContent,el.dataset.id]);
  function setLanguage(code) {
    lang=code==='id'?'id':'en';
    root.lang=lang;
    strings.forEach(([el,en,id])=>{el.textContent=local(en,id)});
    all('.language button').forEach(b=>b.setAttribute('aria-pressed',b.lang===lang));
    aria('.prev',local('Previous illustration','Ilustrasi sebelumnya'));
    aria('.next',local('Next illustration','Ilustrasi berikutnya'));
    aria('figure',local('Conceptual illustrations','Ilustrasi konseptual'));
    aria('.filters',local('Filter publications','Filter publikasi'));
    aria('#query',local('Search publications','Cari publikasi'));
    query.placeholder=local('Title, author or year','Judul, penulis, atau tahun');
    applySearch();
    aria('nav',local('Main','Utama'));
    aria('.mode',local('Dark mode','Mode gelap'));
    document.title = 'Hilmil Pradana — '+local('Computer Vision & Machine Learning','Visi Komputer dan Pembelajaran Mesin');
    showFigure();
  }
  all('.language button').forEach(b=>b.onclick=()=>{
    store('lang',b.lang);setLanguage(b.lang);
  });
  function theme(dark){
    root.classList.toggle('dark',dark);mode.setAttribute('aria-pressed',dark);
    one('meta[name="theme-color"]').content=dark?'#101e1e':'#fafaf6';
  }
  mode.onclick=()=>{
    theme(!root.classList.contains('dark'));
    store('theme',root.classList.contains('dark')?'dark':'light');showFigure();
  };
  function menuState(open){
    menu.setAttribute('aria-expanded',open);nav.classList.toggle('open',open);
  }
  menu.onclick=()=>menuState(!nav.classList.contains('open'));
  document.addEventListener('click',e=>{if(!e.target.closest('.menu'))menuState(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menuState(false);menu.focus()}});
  document.addEventListener('focusin',e=>{if(!e.target.closest('header'))menuState(false)});
  const sections=all('main section'),anchors=all('nav a');
  function current(){
    let active=sections.filter(s=>s.getBoundingClientRect().top<Math.min(160,innerHeight*.35)).pop() || sections[0];
    if(Math.ceil(scrollY+innerHeight)>=root.scrollHeight-2)active=sections[sections.length-1];
    anchors.forEach(a=>{
      if(a.hash==='#'+active.id)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll',current,{passive:true});window.addEventListener('resize',current);
  const query = one('#query');
  const matches = one('#matches');
  const normalize = value=>value.toLowerCase().normalize('NFKC').replace(/[.\s,–—-]+/g,' ').trim();
  const papers = all('.paper').map(p=>({
    p, topics:p.dataset.topics.split(' '),
    text:normalize([...p.querySelectorAll('time,.venue,h3,.authors')].map(el=>el.textContent).join(' '))
  }));
  let topic = 'all';
  function applySearch(){
    const words=normalize(query.value).split(' ').filter(Boolean);
    let count=0;
    for(const {p,topics,text} of papers){
      p.hidden=(topic!=='all'&&!topics.includes(topic)) || !words.every(w=>text.includes(w));
      if(!p.hidden)count++;
    }
    matches.textContent = count===papers.length ? '' : count===0 ?
      local('No results. Try another search or select All.','Tidak ada hasil. Ubah pencarian atau pilih Semua.') :
      local('Showing '+count+' of '+papers.length+' entries','Menampilkan '+count+' dari '+papers.length+' entri');
    current();
  }
  function filter(key){
    topic=key;
    query.value='';
    all('.filters button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===key));
    applySearch();
  }
  query.addEventListener('input',applySearch);
  all('[data-filter]').forEach(b=>b.onclick=()=>filter(b.dataset.filter));
  one('nav a[href="#publications"]').addEventListener('click',()=>filter('all'));
  all('.cite').forEach(b=>b.onclick=()=>{
    const box=document.getElementById(b.getAttribute('aria-controls'));
    box.hidden=!box.hidden;b.setAttribute('aria-expanded',!box.hidden);
  });
  all('.copy').forEach(b=>b.onclick=async()=>{
    const pre=b.nextElementSibling,caption=b.querySelector('span');
    try{
      await navigator.clipboard.writeText(pre.textContent);
      caption.textContent=local('Copied','Tersalin');
    }catch{
      const range=document.createRange();range.selectNodeContents(pre);
      const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
      caption.textContent=local('Text selected. Press Ctrl or ⌘ + C','Teks dipilih. Tekan Ctrl atau ⌘ + C');
    }
    setTimeout(()=>caption.textContent=local('Copy citation','Salin sitasi'),2600);
  });
  one('#year').textContent=new Date().getFullYear();
  theme(store('theme')==='dark');
  filter('all');
  setLanguage(store('lang'));
  window.addEventListener('load',current);
})();
