(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  if (!$('#language')) return;
  const memory = {};
  function read(key) {
    try { return localStorage.getItem(key); } catch { return memory[key]; }
  }
  function write(key,value) {
    memory[key] = value;
    try { if (value) localStorage.setItem(key,value); else localStorage.removeItem(key); } catch {}
  }
  let zh = read('ez-language') === 'zh-Hant';
  let servings = 2, only = false;
  const words = (en,cn) => zh ? cn : en;
  const translated = all('[data-zh]').map(el => [el,el.textContent]);
  const ingredients = all('#ingredients li').map(li => {
    const box = document.createElement('input');
    box.type = 'checkbox';
    const label = document.createElement('label'), span = document.createElement('span');
    const en = li.textContent, cn = li.dataset.cn;
    label.append(box,span);
    li.replaceChildren(label);
    return {en,cn,span};
  });
  function portions() {
    $('#servings').textContent = servings + words(servings===1?' serving':' servings',' 人份');
    $('#minus').disabled = servings===1;
    $('#plus').disabled = servings===12;
    ingredients.forEach(({en,cn,span}) => {
      span.textContent = words(en,cn).replace(/^[0-9]+(?:\.[0-9]+)?/,v => String(Number(v)*servings/2));
    });
  }
  if (ingredients.length) {
    $('#minus').onclick = () => { servings--; portions(); };
    $('#plus').onclick = () => { servings++; portions(); };
  }
  const tiles = all('.tile');
  const q = $('#q'), cat = $('#cat'), saved = $('#saved');
  function filter() {
    let count = 0;
    tiles.forEach(t => {
      t.hidden = !t.dataset.search.toLowerCase().includes(q.value.trim().toLowerCase())
        || (cat.selectedIndex > 0 && cat.value !== t.dataset.cat && cat.value !== t.dataset.group && !(cat.value === "Meat and poultry" && ["Chicken","Pork","Beef"].includes(t.dataset.cat)))
        || (only && !read('fav-'+t.dataset.slug));
      if (!t.hidden) count++;
    });
    $('#empty').hidden = count > 0;
    saved.setAttribute('aria-pressed',only);
    saved.textContent = only ? words('Show all','顯示全部') : words('Favorites','我的收藏');
  }
  if (q) {
    q.oninput = cat.onchange = filter;
    saved.onclick = () => { only = !only; filter(); };
  }
  const favorites = tiles.map(t => {
    const b = document.createElement('button');
    b.className = 'heart';
    t.append(b);
    return [b,t.dataset.slug,t.querySelector('h2 a')];
  });
  if ($('#fav')) favorites.push([$('#fav'),$('#fav').dataset.slug,$('h1')]);
  function render() {
    document.documentElement.lang = words('en','zh-Hant');
    translated.forEach(([el,en]) => el.textContent = words(en,el.dataset.zh));
    $('#language').textContent = words('繁體中文','English');
    $('#language').lang = words('zh-Hant','en');
    all('img.recipe-photo').forEach(img => {
      const title = img.parentNode.querySelector('h1,h2 a');
      img.alt = words('AI illustration of ','人工智能示意圖 · ')+title.textContent;
    });
    if (q) {
      q.placeholder = words('Search dishes or ingredients','搜尋菜式或食材');
      q.setAttribute('aria-label',q.placeholder);
      cat.setAttribute('aria-label',words('Category','分類'));
      filter();
    }
    if (ingredients.length) {
      $('#minus').setAttribute('aria-label',words('Decrease servings','減少份量'));
      $('#plus').setAttribute('aria-label',words('Increase servings','增加份量'));
      portions();
    }
    favorites.forEach(([b,slug,title]) => {
      const key = 'fav-'+slug, on = !!read(key);
      const action = on ? words('Remove favorite','取消收藏') : words('Save favorite','加入收藏');
      b.textContent = b.id ? action : on ? '♥' : '♡';
      b.setAttribute('aria-pressed',on);
      b.setAttribute('aria-label',action+' · '+title.textContent);
      b.onclick = () => { write(key,read(key)?null:'1'); render(); };
    });
  }
  $('#language').onclick = () => {
    zh = !zh;
    write('ez-language',words('en','zh-Hant'));
    render();
  };
  window.addEventListener('pageshow',() => { zh = read('ez-language') === 'zh-Hant'; render(); });
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
})();