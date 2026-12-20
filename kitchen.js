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
  const zh = document.documentElement.lang === 'zh-Hant';
  if (location.pathname === '/' && read('ez-language') === 'zh-Hant') {
    location.replace('/zh/' + location.search + location.hash);
    return;
  }
  write('ez-language',zh?'zh-Hant':'en');
  let servings = 2, only = false;
  const words = (en,cn) => zh ? cn : en;

  const ingredients = all('#ingredients li').map(li => {
    const box = document.createElement('input');
    box.type = 'checkbox';
    const label = document.createElement('label'), span = document.createElement('span');
    const ingredient = li.textContent;
    label.append(box,span);
    li.replaceChildren(label);
    return {ingredient,span};
  });
  // Quantities in the recipe HTML are for two servings.
  const units = [
    ['egg white','egg whites'], ['clove garlic','cloves garlic'],
    ['dried chilli','dried chillies'], ['green bell pepper','green bell peppers'],
    ['bell pepper','bell peppers'], ['red chilli','red chillies'],
    ['tomato','tomatoes'], ['onion','onions'], ['egg','eggs'],
    ['scallion','scallions'], ['ripe mango','ripe mangoes'],
    ['boneless pork chop','boneless pork chops'], ['wonton wrapper','wonton wrappers'],
    ['dried red date','dried red dates'], ['pitted red date','pitted red dates'],
    ['dried shiitake mushroom','dried shiitake mushrooms']
  ];
  function scaleIngredient(ingredient, servings, zh) {
    const match = ingredient.match(/^([0-9]+(?:\.[0-9]+)?)\s*(.*)$/);
    if (!match) return ingredient;
    const quantity = Number(match[1]) * servings / 2;
    const whole = Math.floor(quantity);
    const fraction = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'][(quantity-whole)*8];
    const amount = fraction ? (whole || '') + fraction : String(quantity);
    let label = match[2];
    if (zh) return amount + label;
    const single = quantity <= 1;
    const pair = units.find(pair => pair.includes(label));
    if (pair) label = pair[single ? 0 : 1];
    label = label.replace(/^(slice|cup)s? /, (_,unit) => unit + (single ? ' ' : 's '));
    return amount + ' ' + label;
  }
  function portions() {
    $('#servings').textContent = servings + words(servings===1?' serving':' servings',' 人份');
    $('#minus').disabled = servings===1;
    $('#plus').disabled = servings===12;
    ingredients.forEach(({ingredient,span}) => {
      span.textContent = scaleIngredient(ingredient, servings, zh);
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
  const dish = $('#fav')?.dataset.slug;
  if (dish && $('.feedback')) {
    const key = 'ez-note-' + dish;
    const panel = document.createElement('details');
    panel.className = 'cooknotes';
    panel.innerHTML = '<summary></summary><p></p><label for="kitchen-note"></label><textarea rows="4" id="kitchen-note"></textarea><button type="button"></button> <span role="status"></span>';
    const field = panel.querySelector('textarea'), status = panel.querySelector('span');
    const save = panel.querySelector('button');
    const summary = panel.querySelector('summary');
    const refresh = () => {
      summary.textContent = read(key) ? words('My cooking notes · Saved','我的試煮筆記 · 已儲存') : words('My cooking notes','我的試煮筆記');
    };
    refresh();
    panel.querySelector('p').textContent = words('Saved in this browser only, shared across both languages. Save before leaving. To delete a note, empty the box and save.','只儲存在這個瀏覽器，中英文版共用。離開前請儲存。清空內容再儲存即可刪除筆記。');
    panel.querySelector('label').textContent = words('What worked? What would you change?','哪一步最成功？下次想怎樣改？');
    field.placeholder = words('Servings, thickness, heat, actual minutes and texture…','份量、厚度、火力、實際時間及口感…');
    field.value = read(key) || '';
    save.textContent = words('Save note','儲存筆記');
    field.oninput = () => {
      status.textContent = words('Unsaved changes','尚未儲存');
      summary.textContent = words('My cooking notes · Unsaved','我的試煮筆記 · 尚未儲存');
    };
    save.onclick = () => {
      const note = field.value.trim();
      try {
        if (note) localStorage.setItem(key,note);
        else localStorage.removeItem(key);
        field.value = note;
        refresh();
        status.textContent = note ? words('Saved on this device','已在此裝置儲存') : words('No note saved','筆記已清空');
      } catch {
        status.textContent = words('Cannot save here. Copy your text before leaving.','無法儲存，離開前請複製內容。');
      }
    };
    $('.feedback').before(panel);
  }
  const language = $('#language');
  language.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    write('ez-language', zh ? 'en' : 'zh-Hant');
    try {
      sessionStorage.setItem('ez-switch',JSON.stringify({
        path: language.pathname, servings, only,
        category: cat?.value, query: q?.value,
        checked: all('#ingredients input').map(el => el.checked)
      }));
    } catch {}
  });
  try {
    const state = JSON.parse(sessionStorage.getItem('ez-switch'));
    sessionStorage.removeItem('ez-switch');
    if (state?.path === location.pathname) {
      servings = state.servings;
      only = state.only;
      if (q) { q.value = state.query; cat.value = state.category; }
      all('#ingredients input').forEach((el,i) => el.checked = state.checked[i]);
    }
  } catch {}
  window.addEventListener('pageshow',render);
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{});
})();

