(function(){
  if(window.__mmrcReady) return; window.__mmrcReady=true;
  var SHELL='<button type="button" class="btn fab" data-fab hidden>View my quote <span class="count">0</span></button>'+
    '<div class="scrim" data-scrim hidden></div>'+
    '<div class="modal" data-modal hidden role="dialog" aria-label="Package details"><div class="dh"><h2 style="font-size:1.2rem">Customize your package</h2><button type="button" class="x" aria-label="Close">×</button></div><div class="mb"></div></div>'+
    '<div class="modal imodal" data-imodal hidden role="dialog" aria-modal="true" aria-labelledby="mmrc-ititle"><div class="dh"><h2 id="mmrc-ititle"></h2><button type="button" class="x" aria-label="Close">×</button></div><div class="ib"></div><div class="ifoot"></div></div>'+
    '<div class="modal alert" data-alert hidden role="alertdialog" aria-modal="true" aria-label="Outside our delivery area"><div class="ab"></div></div>'+
    '<aside class="drawer" data-drawer hidden aria-label="Your quote"><div class="dh"><h2 style="font-size:1.4rem">Your quote</h2><button type="button" class="x" aria-label="Close">×</button></div><div class="db"></div></aside>';
  function boot(){
  var dataEl=document.getElementById('mmrc-data');
  var D=window.MMRC_DATA||(dataEl&&JSON.parse(dataEl.textContent)); if(!D) return;

  /* Custom signs (Dec 16): Personalize settings by item id. A Catalog settings row "custom_items" (JSON, same shape) can add or override. */
  var CUSTOM_ITEMS={'two-panel-custom-wedding-welcome-sign':{custom_panels:['Tall panel','Short panel'],custom_examples:['e.g. WELCOME','e.g. To the wedding of Olivia and James, October 24, 2026'],custom_preview:'two-panel',custom_paint:['Tall panel','Short panel','Display box']}};
  (function(){var x=D.settings&&D.settings.custom_items;x=x&&typeof x==='object'?x:{};(D.items||[]).forEach(function(i){var c=x[i.id]||CUSTOM_ITEMS[i.id];if(c)for(var k in c)if(i[k]===undefined)i[k]=c[k]})})();
  var S=D.settings, DL=S.delivery;
  var root=document.createElement('div'); root.className='mmrc mmrc-shell'; root.innerHTML=SHELL; document.body.appendChild(root);
  function mounts(kind){return [].slice.call(document.querySelectorAll(kind?'[data-mmrc="'+kind+'"]':'[data-mmrc]'))}
  mounts().forEach(function(m){m.classList.add('mmrc')});
  function $all(sel){return [].slice.call(document.querySelectorAll(sel))}
  var KEY='mmrc-quote-v3', st={};
  try{st=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){st={}}
  var items={}, pkgs={}; D.items.forEach(function(i){items[i.id]=i}); D.packages.forEach(function(p){pkgs[p.id]=p});
  // A variation with "uses" (e.g. "Full set - all sizes") is one of each listed variation: its stock is the fewest of those.
  D.items.forEach(function(i){(i.options||[]).forEach(function(o){if(o.uses&&o.uses.length)o.stock=Math.min.apply(null,o.uses.map(function(n){var x=i.options.filter(function(y){return y.name===n})[0];return x?(+x.stock||0):0}))})});
  // A set listing with "uses_items" (e.g. "Grand Centerpiece Set of 2") is made of other listings: it uses their stock,
  // so a set and the same single piece can't both be booked past what we own. Its own stock = how many full sets fit.
  D.items.forEach(function(i){if(i.uses_items&&i.uses_items.length)i.stock=Math.min.apply(null,i.uses_items.map(function(u){var b=items[u.id];return b?Math.floor((+b.stock||0)/(u.qty||1)):0}))});
  function optPrices(i){return (i.options||[]).map(function(o){return +o.price||0}).filter(function(p){return p>0})}
  function basePrice(i){var p=optPrices(i);return p.length?Math.min.apply(null,p):i.price}
  function fromPrice(i){var p=optPrices(i);return p.length>1&&Math.min.apply(null,p)<Math.max.apply(null,p)}
  function showOptPrice(i,o){return o.price&&(fromPrice(i)||o.price!==basePrice(i))}
  var lines=(st.lines||[]).filter(function(l){return l.kind==='pkg'?pkgs[l.id]:items[l.id]});
  var ev={promo:st.promo||'',from:st.from||'',until:st.until||'',untilAuto:!!st.untilAuto,method:st.method||'Delivery',street:st.street||'',city:st.city||'',zip:st.zip||'',miles:st.miles==null?null:st.miles,milesFor:st.milesFor||''};
  var ui={cat:'all',q:'',open:false,sent:null,modal:null,item:null,looking:false,lookErr:''};
  var testMiles=(location.search.match(/[?&]miles=([\d.]+)/)||[])[1];
  var minDate=(function(){var d=new Date();d.setDate(d.getDate()+(S.lead_days||0));return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)})();

  // Lola (Dec 23): every delivery-only arch comes with the arch assembly service. One line, one per arch, price from the Sheet.
  var ASM='arch-assembly-and-takedown-service';
  function needsAsm(i){return !!(items[ASM]&&i&&i.category==='arches'&&!i.pickup&&!i.service)}
  function syncAsm(){
    var n=0,last=-1,had=lines.some(function(l){return l.id===ASM});
    lines.forEach(function(l){if(l.kind==='item'&&needsAsm(items[l.id]))n+=l.qty});
    if(!n){if(had)lines=lines.filter(function(l){return !(l.id===ASM&&l.auto)});return}
    lines=lines.filter(function(l){return l.id!==ASM});
    lines.forEach(function(l,x){if(l.kind==='item'&&needsAsm(items[l.id]))last=x});
    lines.splice(last+1,0,{kind:'item',id:ASM,opt:'',qty:n,auto:1});
  }
  function asmTxt(i){return needsAsm(i)?' + '+short(items[ASM].price)+' assembly':''}
  syncAsm();
  /* Tent packages: when the customer hasn't picked an end date, it fills in as the next day (Lola, Dec 28, 2026). They can still change it. */
  function hasTent(){return lines.some(function(l){return l.kind==='pkg'&&pkgs[l.id]&&pkgs[l.id].category==='tent-packages'})}
  function autoUntil(){
    if(!ev.untilAuto||!ev.from||!hasTent()) return;
    var a=ev.from.split('-'), n=new Date(Date.UTC(+a[0],a[1]-1,+a[2]+1)).toISOString().slice(0,10);
    if(n===ev.until) return;
    ev.until=n; $all('.mmrc [data-ev=until]').forEach(function(x){x.value=n});
  }
  function save(){syncAsm();autoUntil();try{localStorage.setItem(KEY,JSON.stringify({promo:ev.promo,lines:lines,from:ev.from,until:ev.until,untilAuto:!!ev.untilAuto,method:ev.method,street:ev.street,city:ev.city,zip:ev.zip,miles:ev.miles,milesFor:ev.milesFor}))}catch(e){}}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function money(n){return '$'+(Math.round(n*100)/100).toFixed(2)}
  function short(n){return '$'+(n%1?n.toFixed(2):n.toLocaleString('en-US'))}
  function toast(t){var el=document.createElement('div');el.className='toast';el.setAttribute('role','status');el.textContent=t;root.appendChild(el);setTimeout(function(){el.remove()},2600)}
  /* GA4 funnel (Dec 1): add_to_cart, view_cart, begin_checkout. Uses the GA4 tag Squarespace loads
     (only after cookie consent). No personal data. generate_lead on a sent quote is in submit(). */
  var tracked={};
  function track(name,params,once){try{if(once){if(tracked[name])return;tracked[name]=1}if(typeof window.gtag==='function')window.gtag('event',name,Object.assign({currency:'USD'},params||{}))}catch(e){}}
  function pretty(d){if(!d)return '';var p=d.split('-');return new Date(+p[0],p[1]-1,+p[2]).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'})}
  function slots(name){
    var bh=S.business_hours||{open:'08:00',close:'20:00'}, o=bh.open.split(':'), c=bh.close.split(':'), out=[];
    for(var m=+o[0]*60+ +o[1]; m<=+c[0]*60+ +c[1]; m+=30){var t=('0'+Math.floor(m/60)).slice(-2)+':'+('0'+m%60).slice(-2); out.push('<option value="'+t+'">'+clock(t)+'</option>')}
    return '<select name="'+name+'"><option value="">Choose a time</option>'+out.join('')+'</select>';
  }
  function clock(t){if(!t)return '';var p=t.split(':'),h=+p[0];return ((h%12)||12)+':'+p[1]+' '+(h<12?'am':'pm')}
  function addrStr(){return [ev.street,ev.city,'TX '+ev.zip].join(', ')}
  function count(){return lines.reduce(function(a,l){return a+(l.auto?0:l.kind==='pkg'?1:l.qty)},0)}

  /* ---------- stock ---------- */
  function choiceOptions(c){ if(c.choices) return c.choices.map(function(a){return {name:a.name,add:a.add,item:a.item,photo:a.photo,qty:a.qty}}); if(c.options) return c.options; var it=items[c.item]; return (it&&it.options)||[] }
  function stockOf(id,opt){
    var it=items[id];
    if(it){ if(it.service) return Infinity; if(it.options&&it.options.length){var o=it.options.filter(function(o){return o.name===opt})[0]; return o?o.stock:0} return it.stock||0 }
    for(var k in pkgs){ var ch=pkgs[k].choices.filter(function(c){return c.item===id&&c.options})[0]; if(ch){var o=ch.options.filter(function(o){return o.name===opt})[0]; return o?o.stock:0} }
    return 0;
  }
  /* Package picks with their own list (arch style, tent). A saved cart from before a pick existed gets the first choice. */
  function listPick(c,sel){ var v=(sel||{})[c.key]; return c.choices.filter(function(a){return a.name===v})[0]||(v==null?c.choices[0]:null) }
  function pickName(c,sel){ var a=c.choices&&listPick(c,sel); return a?a.name:(sel||{})[c.key] }
  function pickAdd(p,sel){ var n=0; p.choices.forEach(function(c){ if(c.choices){var a=c.choices.filter(function(a){return a.name===(sel||{})[c.key]})[0]; if(a) n+=a.add||0} }); return n }
  function usage(list){
    var u={}, alts=[];
    function add(id,opt,q){var k=id+'|'+(opt||''); u[k]=(u[k]||0)+q}
    list.forEach(function(l){
      if(l.kind==='item'&&items[l.id]&&items[l.id].uses_items&&items[l.id].uses_items.length){ items[l.id].uses_items.forEach(function(u){add(u.id,'',(u.qty||1)*l.qty)}); return }
      if(l.kind==='item'){ var so=((items[l.id]||{}).options||[]).filter(function(o){return o.name===l.opt&&o.uses&&o.uses.length})[0]; if(so) so.uses.forEach(function(n){add(l.id,n,l.qty)}); else add(l.id,l.opt,l.qty); return }
      var p=pkgs[l.id];
      p.contents.forEach(function(c){ if(c.alt) alts.push(c); else add(c.item,'',c.qty) });
      p.choices.forEach(function(c){ if(c.choices){var a=listPick(c,l.sel); if(a) add(a.item,'',a.qty||1)} else add(c.item,(l.sel||{})[c.key],c.qty) });
    });
    alts.forEach(function(c){ var k=c.item+'|'; if((u[k]||0)+c.qty<=stockOf(c.item,'')) add(c.item,'',c.qty); else add(c.alt.item,'',c.alt.qty) });
    return u;
  }
  function overflows(list){
    var u=usage(list), bad=[];
    for(var k in u){ var p=k.split('|'); if(u[k]>stockOf(p[0],p[1])) bad.push(k) }
    return bad;
  }
  function label(k){var p=k.split('|'),it=items[p[0]];return (it?it.name:p[0])+(p[1]?' ('+p[1]+')':'')}
  /* ---------- paused items: "Bookable again from" (back_on) set in the dashboard while Lola waits on an order ---------- */
  var today0=(function(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)})();
  function backOn(id){var it=items[id];return it&&it.back_on&&it.back_on>today0?it.back_on:''}
  function anyPaused(){return D.items.some(function(i){return backOn(i.id)})}
  function blocked(id){var b=backOn(id);return b&&ev.from&&ev.from<b?b:''}
  function mday(d){var p=d.split('-');return new Date(+p[0],p[1]-1,+p[2]).toLocaleDateString('en-US',{month:'short',day:'numeric'})}
  // Shown on any rental whose description lists "Setup & Take-Down" as included (the High Peak tents).
  // Cards show it on the photo (.pincl), the item popup shows it as a tag.
  function setupIn(i){return !i.service&&/setup\s*(?:&amp;|&|and)\s*take-?\s?down/i.test(i.description||'')}
  function setupTag(i){return setupIn(i)?'<p class="tag">Setup &amp; take down included</p>':''}
  function pausedTag(id){var b=backOn(id); if(!b) return ''; if(blocked(id)) return '<p class="tag paused">Not available for your dates · available from '+mday(b)+'</p>'; return ev.from?'':'<p class="tag paused">Available for events from '+mday(b)+'</p>'}
  /* Lines whose items (or package contents) can't be booked for the chosen start date. */
  function pausedIssues(){
    if(!ev.from) return [];
    return lines.map(function(l){
      var u=usage([l]),ids=[]; for(var k in u){var id=k.split('|')[0]; if(blocked(id)&&ids.indexOf(id)<0) ids.push(id)}
      if(!ids.length) return '';
      var first=ids.map(blocked).sort().pop();
      var what=l.kind==='pkg'?pkgs[l.id].name+' (it includes '+ids.map(function(id){return items[id].name}).join(', ')+')':items[l.id].name;
      return 'Not available for your dates: '+what+'. It\'s available for events from '+mday(first)+'. Remove it, or choose a start date on or after '+mday(first)+'.';
    }).filter(Boolean);
  }

  /* ---------- money ---------- */
  function linePrice(l){
    if(l.kind==='pkg'){var p=pkgs[l.id]; return p.price+pickAdd(p,l.sel)}
    return unitPrice(l)*l.qty*(perDay(l)?days():1);
  }
  function days(){
    if(!ev.from||!ev.until) return 1;
    var a=ev.from.split('-'),b=ev.until.split('-'), n=Math.round((Date.UTC(+b[0],b[1]-1,+b[2])-Date.UTC(+a[0],a[1]-1,+a[2]))/864e5);
    return Math.max(1,n);
  }
  function unitPrice(l){var it=items[l.id], o=(it.options||[]).filter(function(o){return o.name===l.opt})[0]; return (o&&o.price)||it.price}
  function perDay(l){return l.kind==='item'&&!items[l.id].service}
  function hasFlorals(){return lines.some(function(l){var it=l.kind==='item'&&items[l.id];return it&&(it.category==='florals'||(it.collections||[]).indexOf('florals')>-1)})}
  function hasPkg(){return lines.some(function(l){return l.kind==='pkg'})}
  /* Catalog settings > delivery > "package_delivery": "tents" = tent packages pay the same delivery fee as other rentals,
     wedding packages still include the first miles; "separate" = every package pays it; missing = every package includes it. */
  function pkgSep(p){return DL.package_delivery==='separate'||(DL.package_delivery==='tents'&&p.category==='tent-packages')}
  function pkgFree(){return lines.some(function(l){return l.kind==='pkg'&&!pkgSep(pkgs[l.id])})}
  function deliveryFee(){
    if(ev.method!=='Delivery') return {fee:0,state:'pickup'};
    var m=ev.milesFor===addrStr()?ev.miles:null;
    if(testMiles&&!S.quote_endpoint) m=+testMiles;
    if(m==null) return {fee:null,state:'pending'};
    if(m>DL.max_miles) return {fee:null,state:'far',miles:m};
    var over=Math.max(0,m-DL.included_miles), extra=DL.rounding==='up'?Math.ceil(over):Math.floor(over);
    return {fee:(pkgFree()?0:DL.base_fee)+extra*DL.per_mile,state:'ok',miles:m,extra:extra};
  }
  function promoDef(){var c=(ev.promo||'').toUpperCase();return (S.promos||[]).filter(function(p){return p.code===c})[0]}
  /* {ok, msg} for the code entered, given the cart as it is now */
  function promoState(sub,d){
    if(!ev.promo) return null;
    var p=promoDef(); if(!p) return {ok:false,msg:'That code isn\'t valid.'};
    if(p.min_subtotal&&sub<p.min_subtotal) return {ok:false,p:p,msg:p.code+' is for rentals of '+short(p.min_subtotal)+' or more. Add '+money(p.min_subtotal-sub)+' to use it.'};
    if(p.type==='percent'){
      return {ok:true,p:p,msg:p.code+' applied: '+p.value+'% off'+(p.first_booking_only?'. It\'s for first bookings; we confirm it in your quote.':'.')};
    }
    if(p.type==='free_delivery'){
      if(hasPkg()) return {ok:false,p:p,msg:'Code '+p.code+' can\'t be used with packages.'};
      if(ev.method!=='Delivery') return {ok:false,p:p,msg:p.code+' is for free deliveries within '+p.max_miles+' miles of us. It isn\'t eligible for pickup rentals.'};
      if(d.state==='pending') return {ok:false,p:p,msg:'Enter your delivery address to apply '+p.code+'.'};
      if(d.state!=='ok'||d.miles>p.max_miles) return {ok:false,p:p,msg:p.code+' is for free deliveries within '+p.max_miles+' miles of us.'};
      return {ok:true,p:p,msg:p.code+' applied: free delivery and pickup.'};
    }
    return {ok:false,msg:'That code isn\'t valid.'};
  }
  function totals(){
    var rentals=0,services=0;
    lines.forEach(function(l){ var v=linePrice(l); if(l.kind==='item'&&items[l.id].service) services+=v; else rentals+=v });
    var finishes=lines.reduce(function(a,l){return a+czPaintFee(l)},0);
    var d=deliveryFee(), sub=rentals+services+finishes, pr=promoState(sub,d), discount=0, waived=0;
    if(pr&&pr.ok&&pr.p.type==='percent') discount=Math.round(sub*pr.p.value)/100;
    if(pr&&pr.ok&&pr.p.type==='free_delivery'&&d.fee){ waived=d.fee; d=Object.assign({},d,{fee:0,waived:waived}) }
    var base=sub-discount+(d.fee||0), tax=Math.round(base*S.tax_rate*100)/100;
    return {rentals:rentals,services:services,finishes:finishes,discount:discount,promo:pr,delivery:d,tax:tax,total:base+tax};
  }
  function issues(){
    var out=pausedIssues(), t=totals();
    if(ev.method==='Pickup'){
      var no=lines.filter(function(l){return !l.auto&&(l.kind==='pkg'||!items[l.id].pickup)}).map(function(l){return l.kind==='pkg'?pkgs[l.id].name:items[l.id].name});
      if(no.length) out.push('Delivery only: '+no.join(', ')+'. Choose delivery, or remove '+(no.length>1?'them':'it')+'.');
    }
    if(ev.method==='Delivery'&&!hasPkg()&&t.rentals<DL.min_rental_subtotal) out.push('Delivery needs a '+short(DL.min_rental_subtotal)+' rental minimum. Add '+money(DL.min_rental_subtotal-t.rentals)+' more, or choose pickup.');
    var fmin=DL.floral_min_rental_subtotal!=null?+DL.floral_min_rental_subtotal:150;
    if(ev.method==='Delivery'&&!hasPkg()&&hasFlorals()&&t.rentals>=DL.min_rental_subtotal&&t.rentals<fmin) out.push('Floral delivery orders start at '+short(fmin)+' in rentals. Add '+money(fmin-t.rentals)+' more, or choose pickup.');
    if(ev.method==='Delivery'&&t.delivery.state==='far') out.push(S.outside_area_short);
    if(hasPkg()&&days()>1) out.push('For a longer package rental, contact us at hello@bookmicromoments.com or (936) 244-5270.');
    return out;
  }

  /* ---------- rendering ---------- */
  function eventBar(){
    return '<div class="evt">'+
      '<div class="seg" role="radiogroup" aria-label="Delivery or pickup">'+['Delivery','Pickup'].map(function(m){return '<button type="button" role="radio" aria-checked="'+(ev.method===m)+'" data-method="'+m+'">'+(m==='Delivery'?'Delivery':'I\'ll pick up')+'</button>'}).join('')+'</div>'+
      '<label>From<input type="date" data-ev="from" min="'+minDate+'" value="'+esc(ev.from)+'"></label>'+
      '<label>Until<input type="date" data-ev="until" min="'+esc(ev.from||minDate)+'" value="'+esc(ev.until)+'"></label>'+
      (ev.method==='Pickup'&&S.pickup_address?'<p class="pick"><b>Pickup location:</b> '+esc(S.pickup_address)+'</p>':'')+'</div>';
  }
  function optLbl(i){return i.option_label||((i.options||[]).some(function(o){return o.swatch})?'Color':'Option')}
  function chooseTxt(i){var l=optLbl(i).toLowerCase();return 'Choose '+(/^[aeiou]/.test(l)?'an ':'a ')+l}
  var CHEV=['M15 5l-7 7 7 7','M9 5l7 7-7 7'].map(function(d){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'});
  function cardPics(i){var p=(i.photos||[]).slice();if(i.photo&&p.indexOf(i.photo)<0)p.unshift(i.photo);return p}
  function cardStep(card,d){
    var it=items[card.dataset.id],im=card.querySelector('.ph img'); if(!it||!im) return;
    var p=cardPics(it),n=p.length; if(n<2) return;
    var at=p.indexOf(im.getAttribute('src')),to=at<0?(d>0?0:n-1):(at+d+n)%n;
    im.src=p[to]; new Image().src=p[(to+d+n)%n];
  }
  var swipe=null;
  document.addEventListener('touchstart',function(e){var ph=e.target.closest&&e.target.closest('.mmrc .card .ph');swipe=ph&&e.touches.length===1?{c:ph.closest('.card'),x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
  document.addEventListener('touchend',function(e){if(!swipe)return;var s=swipe,t=e.changedTouches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;swipe=null;if(Math.abs(dx)>35&&Math.abs(dx)>1.5*Math.abs(dy))cardStep(s.c,dx<0?1:-1)},{passive:true});
  function itemCard(i){
    var opts=(i.options||[]).filter(function(o){return o.stock>0});
    var sel=opts.length>1?'<select aria-label="Option for '+esc(i.name)+'" data-opt><option value="">'+esc(chooseTxt(i))+'</option>'+opts.map(function(o){return '<option value="'+esc(o.name)+'">'+esc(o.name)+(showOptPrice(i,o)?' ('+short(o.price)+')':'')+'</option>'}).join('')+'</select>':(opts.length===1?'<p class="blurb">'+esc(opts[0].name)+'</p>':'');
    var n=cardPics(i).length;
    return '<article class="card" data-id="'+esc(i.id)+'">'+
      '<div class="ph"><button type="button" class="phb" data-open-item aria-label="Photos and details: '+esc(i.name)+'">'+(i.photo?'<img loading="lazy" src="'+esc(i.photo)+'" alt="'+esc(i.name)+'" onerror="this.remove()">':'')+
      (setupIn(i)?'<span class="pincl">Setup &amp; take down included</span>':'')+'</button>'+
      (n>1?'<button type="button" class="cnav cprev" data-cstep="-1" aria-label="Previous photo of '+esc(i.name)+'">'+CHEV[0]+'</button><button type="button" class="cnav cnext" data-cstep="1" aria-label="Next photo of '+esc(i.name)+'">'+CHEV[1]+'</button>':'')+'</div>'+
      '<div class="body"><h3><button type="button" class="tbtn" data-open-item>'+esc(i.name)+'</button></h3>'+
      '<p class="price">'+(fromPrice(i)?'From ':'')+short(basePrice(i))+' <small>'+unitText(i)+'</small></p>'+
      (i.blurb?'<p class="blurb">'+esc(i.blurb)+'</p>':'')+
      (!i.pickup&&!i.service?'<p class="tag">'+(panelsOf(i).length?'Delivery + placement':'Delivery only'+asmTxt(i))+'</p>':'')+pausedTag(i.id)+sel+
      '<div class="row"><span class="step"><button type="button" data-dec aria-label="Less">−</button><input type="number" inputmode="numeric" min="1" value="1" aria-label="Quantity of '+esc(i.name)+'"><button type="button" data-inc aria-label="More">+</button></span>'+
      '<button type="button" class="btn" data-add'+(blocked(i.id)?' disabled':'')+'>'+(blocked(i.id)?'Unavailable':(panelsOf(i).length?'Personalize':'Add'))+'</button></div></div></article>';
  }
  function unitText(i){var u=i.unit==='each'?'each':(i.unit==='per chair'?'per chair':'per '+i.unit); return i.service?esc(u):esc(u)+' · 1 day rental'}
  function pkgCard(p){
    return '<article class="card pkg" data-pkg="'+esc(p.id)+'">'+
      '<div class="ph">'+(p.photo?'<img loading="lazy" src="'+esc(p.photo)+'" alt="'+esc(p.name)+'" onerror="this.remove()">':'')+'</div>'+
      '<div class="body"><h3>'+esc(p.name)+'</h3>'+
      '<p class="price">'+short(p.price)+'</p>'+
      (p.separate_value>p.price?'<p class="blurb">If booked separately: '+short(p.separate_value)+'</p>':'')+
      '<p class="blurb">'+(pkgSep(p)?'Setup and takedown included. Delivery from '+short(DL.base_fee)+', based on your address.':'Delivery within '+DL.included_miles+' miles, setup and takedown included.')+'</p>'+
      '<div class="row"><button type="button" class="btn" data-open-pkg>Choose colors &amp; add</button></div></div></article>';
  }
  function matches(m,x){
    var cols=(m.dataset.collections||'').split(',').map(function(c){return c.trim()}).filter(Boolean);
    var cats=(m.dataset.categories||'').split(',').map(function(c){return c.trim()}).filter(Boolean);
    if(!cols.length&&!cats.length) return true;
    return (cols.length&&(x.collections||[]).some(function(c){return cols.indexOf(c)>-1}))||(cats.length&&cats.indexOf(x.category)>-1);
  }
  function searchText(i){return (i.name+' '+(i.blurb||'')+' '+(i.options||[]).map(function(o){return o.name}).join(' ')).toLowerCase()}
  function renderList(m){
    var isCat=m.dataset.mmrc==='catalog', q=(m._q||'').trim().toLowerCase(), cur=m._cat||'all', groups=[];
    // All Rentals with the category menu: the menu filters this page (m._nav = the chosen menu entry, '' = everything).
    var inPage=isCat&&m.dataset.sidebar, pick=inPage?navFind(m._nav):null, all=inPage?navAll():null;
    var fits=function(x){return pick?navMatch(pick,x):all?navMatch(all,x):matches(m,x)};
    D.categories.forEach(function(c){
      if(isCat&&cur!=='all'&&cur!==c.id) return;
      var ps=D.packages.filter(function(p){return p.active!==false&&p.category===c.id&&fits(p)&&(!q||p.name.toLowerCase().indexOf(q)>-1)});
      var its=D.items.filter(function(i){return i.active!==false&&i.category===c.id&&fits(i)&&(!q||searchText(i).indexOf(q)>-1)});
      if(ps.length||its.length) groups.push({c:c,html:ps.map(pkgCard).join('')+its.map(itemCard).join('')});
    });
    var html=pick?navGrid(pick)
      :isCat?groups.map(function(g){return '<h3 class="sec-title">'+esc(g.c.name)+'</h3><div class="grid">'+g.html+'</div>'}).join('')
                  :(groups.length?'<div class="grid">'+groups.map(function(g){return g.html}).join('')+'</div>':'');
    var target=m;
    if(isCat){
      if(!m._built){
        var cats=D.categories.filter(function(c){return D.packages.some(function(p){return p.active!==false&&p.category===c.id&&matches(m,p)})||D.items.some(function(i){return i.active!==false&&i.category===c.id&&matches(m,i)})});
        m.innerHTML=(m.dataset.sidebar?'<div class="lay">'+sidebar()+'<div class="lmain">':'')+'<div class="bar"><div class="cats">'+(cats.length>1&&!m.dataset.sidebar?'<button type="button" class="cat" data-cat="all">All</button>'+cats.map(function(c){return '<button type="button" class="cat" data-cat="'+esc(c.id)+'">'+esc(c.name)+'</button>'}).join(''):'')+'</div><input class="search" type="search" placeholder="Search rentals" aria-label="Search rentals"></div><div class="mlist"></div>'+(m.dataset.sidebar?'</div></div>':'');
        m._built=1;
      }
      target=m.querySelector('.mlist');
      [].forEach.call(m.querySelectorAll('.cat'),function(b){b.setAttribute('aria-pressed',b.dataset.cat===cur)});
    }
    var body=html||'<p class="empty">'+(q?'Nothing matches that search.':'Nothing here right now.')+'</p>';
    if(m.dataset.sidebar&&!isCat){ m.innerHTML='<div class="lay">'+sidebar()+'<div class="lmain">'+body+'</div></div>'; navMark(m,navHere()); return }
    target.innerHTML=body;
    if(inPage) navMark(m);
  }
  // items = always in; not = never in; tags = must also carry one of these; sub = a main category holds everything in its subcategories
  function navMatch(n,x){
    if(x.active===false) return false;
    var cs=x.collections||[],has=function(l){return !!l&&cs.some(function(c){return l.indexOf(c)>-1})};
    if(n.items&&n.items.indexOf(x.id)>-1) return true;
    if(has(n.not)) return false;
    if((has(n.collections)||(n.categories&&n.categories.indexOf(x.category)>-1))&&(!n.tags||has(n.tags))) return true;
    return (n.sub||[]).some(function(s){return navMatch(s,x)});
  }
  // One grid, in subcategory order, each item once.
  function navGrid(n){
    var out=[],seen={};
    (n.sub||[]).concat([n]).forEach(function(s){D.categories.forEach(function(c){
      D.packages.forEach(function(p){if(p.category===c.id&&!seen['p'+p.id]&&navMatch(s,p)){seen['p'+p.id]=1;out.push(pkgCard(p))}});
      D.items.forEach(function(i){if(i.category===c.id&&!seen['i'+i.id]&&navMatch(s,i)){seen['i'+i.id]=1;out.push(itemCard(i))}});
    })});
    return out.length?'<h3 class="sec-title">'+esc(n.label)+'</h3><div class="grid">'+out.join('')+'</div>':'';
  }
  function navCount(n){return D.items.filter(function(i){return navMatch(n,i)}).length+D.packages.filter(function(p){return navMatch(n,p)}).length}
  function navHref(u){var m=window.MMRC_LINKMAP; return (m&&m[u])||u}
  function navLink(n,k,cls){return '<a data-nav="'+esc(k)+'" href="'+esc(n.url?navHref(n.url):navHref(navAll().url)+'?'+navQuery(k))+'"'+(cls?' class="'+cls+'"':'')+'>'}
  function navSubs(n){return (n.sub||[]).filter(function(s){return navCount(s)>0})}
  function sidebar(){
    return '<nav class="side" aria-label="Rental categories"><p class="side-h">Categories</p><ul>'+(S.nav||[]).filter(function(n){return navCount(n)>0}).map(function(n){
      var k=navKey(n),subs=navSubs(n);
      return '<li>'+navLink(n,k)+'<span>'+esc(n.label)+'</span>'+(subs.length?'<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>':'')+'</a>'+
        (subs.length?'<ul class="sub">'+subs.map(function(s){return '<li>'+navLink(s,k+'/'+navKey(s))+esc(s.label)+'</a></li>'}).join('')+'</ul>':'')+'</li>'}).join('')+'</ul><div class="subs"></div></nav>';
  }
  // Which menu entry is the page we are on (category pages).
  function navHere(){
    var here=location.pathname.replace(/\/$/,'')||'/',map=window.MMRC_LINKMAP||{},hit='';
    (S.nav||[]).forEach(function(n){[n].concat(n.sub||[]).forEach(function(s){
      if(!hit&&s.url&&(here===s.url||(map[s.url]&&here.slice(-map[s.url].length)===map[s.url]))) hit=s===n?navKey(n):navKey(n)+'/'+navKey(s)})});
    return hit;
  }
  /* ---------- category menu: filters All Rentals in place (Dec 22) ----------
     Links keep their real category-page address (Google, "open in new tab"); a plain click filters instead. */
  function navKey(n){return n.url==='/all-event-rentals'?'all':n.label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')}
  function navAll(){return (S.nav||[]).filter(function(n){return navKey(n)==='all'})[0]||null}
  // 'signage' or 'signage/easels'. A bare subcategory name (older links such as ?category=mirrors) finds its first home.
  function navCanon(k){
    var p=(k||'').split('/'),nav=(S.nav||[]).filter(function(n){return navCount(n)>0}),g=nav.filter(function(n){return navKey(n)===p[0]})[0];
    if(p[0]==='all') return '';
    if(g){var s=p[1]&&navSubs(g).filter(function(s){return navKey(s)===p[1]})[0];return navKey(g)+(s?'/'+p[1]:'')}
    g=nav.filter(function(n){return navSubs(n).some(function(s){return navKey(s)===p[0]})})[0];
    return g?navKey(g)+'/'+p[0]:'';
  }
  function navFind(k){
    k=navCanon(k); if(!k) return null; var p=k.split('/'),g=S.nav.filter(function(n){return navKey(n)===p[0]})[0];
    return p[1]?navSubs(g).filter(function(s){return navKey(s)===p[1]})[0]:g;
  }
  function navQuery(k){var p=k.split('/');return 'category='+encodeURIComponent(p[0])+(p[1]?'&type='+encodeURIComponent(p[1]):'')}
  function navParam(){var q=new URLSearchParams(location.search),c=q.get('category')||'',t=q.get('type');return c&&t?c+'/'+t:c}
  // What the address asks for: ?category=…, else the page's own category ('' = everything).
  function navStart(m){var p=navParam();return p==='all'?'':(p&&navCanon(p))||m._home||''}
  function navMount(){return mounts('catalog').filter(function(m){return m.dataset.sidebar})[0]||null}
  function navMark(m,here){
    var k=(here===undefined?navCanon(m._nav)||'all':here),top=k.split('/')[0],g=(S.nav||[]).filter(function(n){return navKey(n)===top})[0],subs=g?navSubs(g):[],row=m.querySelector('.side .subs');
    if(row) row.innerHTML=subs.length?navLink(g,top)+'All</a>'+subs.map(function(s){return navLink(s,top+'/'+navKey(s))+esc(s.label)+'</a>'}).join(''):'';
    [].forEach.call(m.querySelectorAll('.side a'),function(a){var on=a.dataset.nav===k;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current',here===undefined?'true':'page');else a.removeAttribute('aria-current')});
    [].forEach.call(m.querySelectorAll('.side>ul>li'),function(li){
      var a=li.firstChild,open=a.dataset.nav===top; li.classList.toggle('open',open);
      if(li.querySelector('.sub')) a.setAttribute('aria-expanded',open);
    });
    [[m.querySelector('.side>ul'),m.querySelector('.side>ul>li.open>a')],[row,row&&row.querySelector('a.on')]].forEach(function(p){
      var u=p[0],on=p[1]; if(u&&on&&u.scrollWidth>u.clientWidth) u.scrollLeft+=on.getBoundingClientRect().left-u.getBoundingClientRect().left-(u.clientWidth-on.offsetWidth)/2;
    });
  }
  function navTop(){
    var h=document.querySelector('#header')||document.querySelector('header'),b=0;
    if(h&&/fixed|sticky/.test(getComputedStyle(h).position)) b=Math.max(0,h.getBoundingClientRect().bottom);
    document.documentElement.style.setProperty('--mmrc-top',Math.round(b)+'px'); return b;
  }
  function navToList(m,always){
    var y=m.getBoundingClientRect().top-navTop()-12;
    if(always||y<0) window.scrollTo({top:Math.max(0,window.pageYOffset+y),behavior:'instant'});
  }
  function navGo(m,k,how){
    m._nav=navCanon(k); m._q=''; var s=m.querySelector('.search'); if(s) s.value='';
    renderList(m);
    if(how==='push'){navUrl(m,'pushState');navToList(m)}
  }
  function navUrl(m,fn){
    var u=new URL(location.href),k=m._nav||'',p=(k===(m._home||'')?'':k||'all').split('/');   // the page's own category needs no ?category
    if(p[0])u.searchParams.set('category',p[0]);else u.searchParams.delete('category');
    if(p[1])u.searchParams.set('type',p[1]);else u.searchParams.delete('type');
    if(u.href!==location.href)history[fn](null,'',u.href);
  }
  function navInit(){
    // Category pages (Arches & Draping, Signage…): the same in-place menu as All Rentals, opened on the page's own category.
    var home=navHere();
    if(!navMount()&&home&&home!=='all') mounts('list').filter(function(x){return x.dataset.sidebar}).slice(0,1).forEach(function(x){x.dataset.mmrc='catalog';x._home=home});
    var m=navMount(), tick=0;
    if(m) m._nav=navStart(m);
    if(!document.querySelector('[data-mmrc][data-sidebar]')) return;
    function sync(){if(!tick)tick=requestAnimationFrame(function(){tick=0;navTop()})}
    window.addEventListener('scroll',sync,{passive:true}); window.addEventListener('resize',sync); sync();
    document.addEventListener('click',function(e){
      var a=e.target.closest&&e.target.closest('.mmrc .side a[data-nav]');
      if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
      var cm=a.closest('[data-mmrc]'),all=navAll();
      var li=a.parentNode;   // the open main category again: fold or unfold its list
      if(a.classList.contains('on')&&a.hasAttribute('aria-expanded')&&matchMedia('(min-width:821px)').matches){e.preventDefault();a.setAttribute('aria-expanded',li.classList.toggle('open'));return}
      if(cm===m){e.preventDefault();navGo(m,a.dataset.nav,'push');return}
      if(all&&!a.classList.contains('on')){e.preventDefault();location.href=navHref(all.url)+(a.dataset.nav==='all'?'':'?'+navQuery(a.dataset.nav))}
    });
    if(m) window.addEventListener('popstate',function(){navGo(m,navStart(m))});
  }
  // Arriving from a category page (?category=…): start at the items, not at the top banner.
  function navLand(){
    var m=navMount(),nv=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};
    if(!m||!navParam()||(nv.type&&nv.type!=='navigate')) return;
    var moved=false,stop=function(){moved=true}; ['wheel','touchstart','keydown','mousedown'].forEach(function(t){window.addEventListener(t,stop,{once:true,passive:true})});
    navToList(m,true);
    [200,700,1500].forEach(function(t){setTimeout(function(){if(!moved)navToList(m,true)},t)});
  }
  function renderCatalog(){mounts('list').concat(mounts('catalog')).forEach(renderList)}
  function renderTop(){mounts('dates').forEach(function(m){m.innerHTML=eventBar()})}

  function lineHtml(l,n){
    if(l.kind==='pkg'){
      var p=pkgs[l.id], sel=p.choices.map(function(c){var a=c.choices&&listPick(c,l.sel), v=a?a.name:(l.sel||{})[c.key];return esc(c.label)+': '+esc(v)+(a&&a.add?' (+'+short(a.add)+')':'')}).join('<br>');
      return '<div class="line"><img src="'+esc(p.photo)+'" alt="" onerror="this.style.visibility=\'hidden\'"><div><div class="nm">'+esc(p.name)+'</div><div class="op">'+sel+'</div><div class="op">'+money(linePrice(l))+'</div><button type="button" class="rm" data-rm="'+n+'">Remove</button></div><span></span></div>';
    }
    if(l.auto) return '<div class="line"><img src="'+esc(items[l.id].photo)+'" alt="" onerror="this.style.visibility=\'hidden\'"><div><div class="nm">'+esc(items[l.id].name)+'</div><div class="op">Required with every delivery-only arch</div><div class="op">'+money(unitPrice(l))+' × '+l.qty+' = '+money(linePrice(l))+'</div></div><span></span></div>';
    var i=items[l.id], lo=(i.options||[]).filter(function(o){return o.name===l.opt})[0];
    return '<div class="line"><img src="'+esc((lo&&lo.photo)||i.photo)+'" alt="" onerror="this.style.visibility=\'hidden\'">'+
      '<div><div class="nm">'+esc(i.name)+'</div>'+(l.opt?'<div class="op">'+esc(l.opt)+'</div>':'')+(l.custom?'<div class="op czsum">'+czLines(l.custom).map(esc).join('<br>')+(czPaintFee(l)?'<br>Custom paint: '+czPainted(l.custom)+' × '+short(czFee(i))+' = '+money(czPaintFee(l)):'')+'</div>':(panelsOf(i).length?'<div class="op czsum">Sign details: to be sent later</div>':''))+
      '<div class="op">'+money(unitPrice(l))+' × '+l.qty+(perDay(l)&&days()>1?' × '+days()+' days':'')+' = '+money(linePrice(l))+'</div>'+
      '<button type="button" class="rm" data-rm="'+n+'">Remove</button></div>'+
      '<span class="step"><button type="button" data-ldec="'+n+'" aria-label="Less">−</button><input type="number" min="1" value="'+l.qty+'" data-lq="'+n+'" aria-label="Quantity"><button type="button" data-linc="'+n+'" aria-label="More">+</button></span></div>';
  }
  function addressHtml(){
    if(ev.method!=='Delivery') return '<p class="note">'+esc(S.pickup_note)+'</p>';
    return '<div class="addr"><p class="legend">Delivery address</p>'+
      '<label>Street address<span class="ac"><input data-ev="street" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" placeholder="Start typing your address" value="'+esc(ev.street)+'"><span class="acl" role="listbox" hidden></span></span></label>'+
      '<div class="two"><label>City<input data-ev="city" autocomplete="address-level2" value="'+esc(ev.city)+'"></label>'+
      '<label>ZIP<input data-ev="zip" inputmode="numeric" autocomplete="postal-code" maxlength="10" value="'+esc(ev.zip)+'"></label></div></div>';
  }
  function totalsHtml(){
    var t=totals(), d=t.delivery, r='';
    r+='<div class="tr"><span>Rentals'+(hasPkg()?' and packages':'')+(days()>1?' ('+days()+'-day rental)':'')+'</span><span>'+money(t.rentals)+'</span></div>';
    if(t.services) r+='<div class="tr"><span>Setup services</span><span>'+money(t.services)+'</span></div>';
    if(t.finishes) r+='<div class="tr"><span>Custom paint</span><span>'+money(t.finishes)+'</span></div>';
    if(t.discount) r+='<div class="tr disc"><span>Discount ('+esc(t.promo.p.code)+')</span><span>−'+money(t.discount)+'</span></div>';
    if(ev.method==='Pickup') r+='<div class="tr"><span>Pickup</span><span>'+money(0)+'</span></div>';
    else {
      var lbl='Delivery', val;
      if(d.state==='ok'){ lbl+=' ('+d.miles.toFixed(1)+' mi)'; val=d.waived?'<s>'+money(d.waived)+'</s> Free':money(d.fee) }
      else if(d.state==='far') val='Outside our area';
      else if(ui.looking) val='Checking…';
      else if(ui.lookErr) val='We\'ll confirm';
      else val=S.quote_endpoint?'Enter your address':'Shown once requests are on';
      r+='<div class="tr"><span>'+lbl+'</span><span>'+val+'</span></div>';
    }
    r+='<div class="tr"><span>Tax ('+(S.tax_rate*100).toFixed(2).replace(/0$/,'')+'%)</span><span>'+money(t.tax)+'</span></div>';
    r+='<div class="tr grand"><span>Estimated total with tax</span><span>'+money(t.total)+'</span></div>';
    var notes='';
    if(ev.method==='Delivery'){
      notes+='<p class="note">Delivery: '+short(DL.base_fee)+' covers the first '+DL.included_miles+' miles, then '+short(DL.per_mile)+' per mile.'+(hasPkg()&&!pkgFree()?' Setup and takedown are included with packages.':DL.package_delivery==='separate'?'':(DL.package_delivery==='tents'?' Wedding ceremony packages':' Packages')+' include the first '+DL.included_miles+' miles.')+'</p>';
      if(ui.lookErr) notes+='<p class="note">'+esc(ui.lookErr)+'</p>';
    }
    issues().forEach(function(x){notes+='<p class="warn">'+esc(x)+'</p>'});
    var pr=t.promo;
    notes+='<div class="promo">'+(ev.promo?
      '<p class="'+(pr&&pr.ok?'ok':'warn')+'">'+esc(pr?pr.msg:'')+' <button type="button" class="rm" data-promo-remove>Remove code</button></p>':
      '<label class="pl">Promo code<span class="prow"><input data-promo-input autocapitalize="characters" placeholder="Enter code"><button type="button" class="btn ghost" data-promo-apply>Apply</button></span></label>')+'</div>';
    return '<div class="tots" data-totals>'+r+notes+'</div>';
  }
  function formHtml(){
    var del=ev.method==='Delivery';
    return '<form novalidate data-form>'+
      '<div class="two"><label>First name<input name="first_name" autocomplete="given-name"></label><label>Last name<input name="last_name" autocomplete="family-name"></label></div>'+
      '<div class="two"><label>Phone<input name="phone" type="tel" autocomplete="tel"></label><label>Email<input name="email" type="email" autocomplete="email"></label></div>'+
      (del?'<div class="two"><label>Event start time <span class="opt">(optional)</span><input name="start_time" type="time"></label>'+
        '<label>Preferred delivery window <span class="opt">(optional)</span><input name="delivery_window" placeholder="e.g. 9 to 11 am"></label></div>'+
        '<div class="two"><label>Setup location<select name="setup_location"><option value="">Choose</option><option>Indoor</option><option>Outdoor</option><option>Both</option></select></label>'+
        '<label>Setup surface <span class="opt">(optional)</span><input name="setup_surface" placeholder="Grass, patio, concrete…"></label></div>'+
        '<label>Delivery instructions <span class="opt">(optional)</span><input name="delivery_notes" placeholder="Gate code, parking, stairs"></label>'
       :'<div class="two"><label>Preferred pickup time <span class="opt pd-from">('+esc(pretty(ev.from)||'start date')+')</span>'+slots('pickup_time')+'</label>'+
        '<label>Preferred return time <span class="opt pd-until">('+esc(pretty(ev.until)||'end date')+')</span>'+slots('return_time')+'</label></div>'+(S.business_hours?'<p class="note">Pickups and returns: '+esc(S.business_hours.label)+'.</p>':''))+
      '<div class="two"><label>What are you celebrating? <span class="opt">(optional)</span><input name="occasion"></label>'+
      '<label>Guest count <span class="opt">(optional)</span><input name="guests" type="number" min="1" inputmode="numeric"></label></div>'+

      '<label>Notes <span class="opt">(optional)</span><textarea name="notes" rows="3" placeholder="Colors, timing, anything else"></textarea></label>'+
      '<label class="check"><input type="checkbox" name="terms"><span>I agree to Micro Moments Co. <a href="'+esc(S.terms_url)+'" target="_blank" rel="noopener">Rental Terms &amp; Conditions</a></span></label>'+
      '<label class="check"><input type="checkbox" name="marketing"><span>Send me news about new rentals and offers</span></label>'+
      '<p class="note">'+esc(S.terms_note).replace(/\s*\n+\s*/g,'</p><p class="note">')+'</p><p class="err" data-err role="alert"></p>'+
      '<button class="btn" type="submit">Request My Rentals</button></form>';
  }
  function renderCart(){
    var fab=root.querySelector('[data-fab]');
    var cnt=count(); if(cnt>(ui.lastCount||0)&&ui.lastCount!=null){fab.classList.remove('bump');void fab.offsetWidth;fab.classList.add('bump')} ui.lastCount=cnt;
    helpNote(); fab.querySelector('.count').textContent=cnt; fab.hidden=!lines.length&&!ui.sent; document.body.classList.toggle('mmrc-bar',!fab.hidden);
    var d=root.querySelector('[data-drawer]'), s=root.querySelector('[data-scrim]');
    d.hidden=!ui.open; scrim(); lock(); cookieGap();
    if(mounts('quote').length) fab.hidden=true;
    var targets=mounts('quote'); if(ui.open) targets.push(d.querySelector('.db'));
    targets.forEach(function(b){
      var keep={}, f=b.querySelector('[data-form]');
      if(f) [].forEach.call(f.elements,function(el){if(el.name) keep[el.name]=el.type==='checkbox'?el.checked:el.value});
      b.innerHTML=cartBody();
      var f2=b.querySelector('[data-form]');
      if(f2) [].forEach.call(f2.elements,function(el){if(el.name&&keep[el.name]!=null){if(el.type==='checkbox')el.checked=keep[el.name];else el.value=keep[el.name]}});
    });
  }
  function cartBody(){
    if(ui.sent) return '<div class="msg">'+ui.sent+'</div>';
    if(!lines.length) return '<p class="empty">Your quote is empty. Add a few pieces to get started.</p>'+helpHtml(true);
    var noPick=ev.method==='Pickup'?lines.filter(function(l){return !l.auto&&(l.kind==='pkg'||!items[l.id].pickup)}):[];
    if(noPick.length){
      var names=noPick.map(function(l){return l.kind==='pkg'?pkgs[l.id].name:items[l.id].name});
      var pk=noPick.some(function(l){return l.kind==='pkg'});
      return eventBar()+lines.map(lineHtml).join('')+
        '<div class="stopbox" role="alert"><p><b>'+(pk?'Packages':'Some items')+' can\'t be picked up.</b> '+esc(names.join(', '))+(names.length>1?' are':' is')+' delivered, set up and taken down by our team.</p>'+
        '<p>Switch to delivery to continue, or remove '+(names.length>1?'them':'it')+' to pick up the rest.</p>'+
        '<button type="button" class="btn" data-method="Delivery">Switch to delivery</button></div>';
    }
    return eventBar()+lines.map(lineHtml).join('')+addressHtml()+totalsHtml()+helpHtml(true)+formHtml();
  }
  function refreshTotals(){$all('.mmrc [data-totals]').forEach(function(el){el.outerHTML=totalsHtml()})}

  function renderModal(){
    var m=root.querySelector('[data-modal]'); m.hidden=!ui.modal; scrim(); lock();
    if(!ui.modal) return;
    var p=pkgs[ui.modal.id], sel=ui.modal.sel;
    var add=pickAdd(p,sel);
    var keys=p.choices.map(function(c){return c.key});
    if(ui.modal.open===undefined) ui.modal.open=keys[0];
    var ch=p.choices.map(function(c,idx){
      var opts=choiceOptions(c).filter(function(o){ if(c.choices) return stockOf(o.item,'')>=(o.qty||1)&&!blocked(o.item); return o.stock==null||o.stock>0 });
      if(sel[c.key]!=null&&!opts.some(function(o){return o.name===sel[c.key]})) delete sel[c.key]; if(sel[c.key]==null&&opts.length===1) sel[c.key]=opts[0].name;
      var cur=opts.filter(function(o){return o.name===sel[c.key]})[0]||{}, open=ui.modal.open===c.key, done=ui.modal.picked&&ui.modal.picked[c.key];
      var thumb=cur.photo?'<img src="'+esc(cur.photo)+'" alt="">':(cur.swatch?'<span class="sw" style="background:'+esc(cur.swatch)+'"></span>':'');
      var head='<button type="button" class="chead" data-open-choice="'+esc(c.key)+'" aria-expanded="'+open+'">'+
        '<span class="step-n">'+(idx+1)+'</span><span class="cht"><b>'+esc(c.label)+'</b>'+(c.qty>1?' <span class="opt">(for '+c.qty+')</span>':'')+
        '<br><span class="chosen">'+(cur.name?esc(cur.name)+(cur.add?' (+'+short(cur.add)+')':''):'<span class="need-t">Choose one</span>')+'</span></span>'+
        (!open&&thumb?'<span class="cthumb">'+thumb+'</span>':'')+'<span class="chg">'+(open?'':'Change')+'</span></button>';
      if(!open) return '<div class="ch closed">'+head+'</div>';
      return '<div class="ch">'+head+
        // Chair sash step: show the sash tied on a chair until a color is picked
        (cur.photo?'<img class="chimg" src="'+esc(cur.photo)+'" alt="'+esc(c.label+': '+cur.name)+'">':(c.item==='satin-chair-sash'&&items[c.item]&&items[c.item].photo?'<img class="chimg" src="'+esc(items[c.item].photo)+'" alt="Satin sash tied in a bow on a white garden chair">':''))+
        '<div class="tiles" role="radiogroup" aria-label="'+esc(c.label)+'">'+opts.map(function(o){
          var on=o.name===sel[c.key];
          return '<button type="button" class="tile" role="radio" aria-checked="'+on+'" data-choice="'+esc(c.key)+'" data-val="'+esc(o.name)+'" title="'+esc(o.name)+'">'+
            (o.photo?'<img src="'+esc(o.photo)+'" alt="" loading="lazy">':(o.swatch?'<span class="sw" style="background:'+esc(o.swatch)+'"></span>':''))+
            '<span class="tl">'+esc(o.name)+(o.add?' +'+short(o.add):'')+'</span></button>'}).join('')+'</div>'+
        '<button type="button" class="btn ghost nextc" data-next-choice="'+esc(c.key)+'">'+(idx<keys.length-1?'Next: '+esc(p.choices[idx+1].label):'Done')+'</button></div>';
    }).join('');
    m.querySelector('.mb').innerHTML=
      (p.photo?'<img class="mimg" src="'+esc(p.photo)+'" alt="'+esc(p.name)+'">':'')+
      '<h2>'+esc(p.name)+'</h2><p class="price">'+short(p.price+add)+(p.separate_value>p.price?' <small>If booked separately: '+short(p.separate_value+add)+'</small>':'')+'</p>'+
      '<p class="legend">What\'s included</p><ul class="inc">'+p.includes.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'+
      '<div class="choices">'+ch+'</div>'+
      '<button type="button" class="btn" data-add-pkg>Add to quote · '+short(p.price+add)+'</button>';
  }
  /* ---------- item detail popup: gallery, full description, options, add to quote ---------- */
  function itemOpts(it){return (it.options||[]).filter(function(o){return o.stock>0})}
  function itemPics(it,o){
    var out=[]; [o&&o.photo].concat(it.photos&&it.photos.length?it.photos:[it.photo]).forEach(function(u){if(u&&out.indexOf(u)<0)out.push(u)}); return out;
  }
  function renderItem(){
    var m=root.querySelector('[data-imodal]'); m.hidden=!ui.item; scrim(); lock();
    if(!ui.item) return;
    var it=items[ui.item.id], opts=itemOpts(it);
    if(!opts.some(function(o){return o.name===ui.item.opt})) ui.item.opt=opts.length===1?opts[0].name:'';
    var o=opts.filter(function(o){return o.name===ui.item.opt})[0], pics=itemPics(it,o), unit=(o&&o.price)||it.price, qty=ui.item.qty;
    var lbl=it.option_label||(opts.some(function(o){return o.swatch})?'Color':'Option');
    var gal='<div class="gal"><div class="gtrack" data-gtrack tabindex="0" aria-label="Photos of '+esc(it.name)+'">'+pics.map(function(u,n){return '<img src="'+esc(u)+'" alt="'+esc(it.name+(pics.length>1?', photo '+(n+1)+' of '+pics.length:''))+'"'+(n?' loading="lazy"':'')+'>'}).join('')+'</div>'+
      (pics.length>1?'<button type="button" class="gnav gprev" data-gstep="-1">‹</button><button type="button" class="gnav gnext" data-gstep="1">›</button><span class="gcount" aria-hidden="true"><span data-gnum>1</span> / '+pics.length+'</span>':'')+'</div>'+
      (pics.length>1?'<div class="gthumbs">'+pics.map(function(u,n){return '<button type="button" class="gthumb" data-gthumb="'+n+'" aria-label="Photo '+(n+1)+' of '+pics.length+'" aria-current="'+(n===0)+'"><img src="'+esc(u)+'" alt=""></button>'}).join('')+'</div>':'');
    var choose=opts.length>1?'<div class="iopts"><p class="legend">'+esc(lbl)+': <span class="chosen">'+(ui.item.opt?esc(ui.item.opt):'<span class="need-t">'+esc(chooseTxt(it))+'</span>')+'</span></p>'+
      '<div class="tiles" role="radiogroup" aria-label="'+esc(lbl)+'">'+opts.map(function(x){var on=x.name===ui.item.opt;
        return '<button type="button" class="tile" role="radio" aria-checked="'+on+'" data-iopt="'+esc(x.name)+'" title="'+esc(x.name)+'">'+
          (x.photo?'<img src="'+esc(x.photo)+'" alt="">':(x.swatch?'<span class="sw" style="background:'+esc(x.swatch)+'"></span>':''))+
          '<span class="tl">'+esc(x.name)+(showOptPrice(it,x)?' '+short(x.price):'')+'</span></button>'}).join('')+'</div></div>'
      :(opts.length===1?'<p class="legend">'+esc(lbl)+': <span class="chosen">'+esc(opts[0].name)+'</span></p>':'');
    m.querySelector('#mmrc-ititle').textContent=it.name;
    m.querySelector('.ib').innerHTML='<div class="igrid"><div class="icol">'+(panelsOf(it).length?czSideHtml(it):'')+'<div data-igal>'+gal+'</div></div><div class="iinfo">'+
      '<p class="price">'+short(unit)+' <small>'+unitText(it)+'</small></p>'+
      (!it.pickup&&!it.service?'<p class="tag">'+(panelsOf(it).length?'Delivery + placement':'Delivery only'+asmTxt(it))+'</p>':'')+setupTag(it)+pausedTag(it.id)+choose+
      '<div class="idesc">'+(it.description||(it.blurb?'<p>'+esc(it.blurb)+'</p>':''))+'</div>'+(panelsOf(it).length?czHtml2(it,ui.item.cz):'')+'</div></div>';
    m.querySelector('.ifoot').innerHTML='<span class="step"><button type="button" data-iqd="-1" aria-label="Less">−</button><input type="number" inputmode="numeric" min="1" value="'+qty+'" data-iqty aria-label="Quantity of '+esc(it.name)+'"><button type="button" data-iqd="1" aria-label="More">+</button></span>'+
      (blocked(it.id)?'<button type="button" class="btn" data-add-item disabled>Not available for your dates</button>':'<button type="button" class="btn" data-add-item>Add to quote · '+short(unit*qty)+'</button>');
    var tr=m.querySelector('[data-gtrack]');
    tr.addEventListener('scroll',function(){clearTimeout(tr._t);tr._t=setTimeout(function(){gallerySync(m)},60)},{passive:true});
  }
  function gallerySync(m){
    var tr=m.querySelector('[data-gtrack]'); if(!tr) return; var n=Math.round(tr.scrollLeft/Math.max(1,tr.clientWidth));
    var num=m.querySelector('[data-gnum]'); if(num) num.textContent=n+1;
    [].forEach.call(m.querySelectorAll('[data-gthumb]'),function(b){b.setAttribute('aria-current',+b.dataset.gthumb===n)});
  }
  function galleryGo(n,step){
    var m=root.querySelector('[data-imodal]'), tr=m.querySelector('[data-gtrack]'), k=tr.children.length;
    if(step) n=(Math.round(tr.scrollLeft/tr.clientWidth)+step+k)%k;
    tr.scrollTo({left:n*tr.clientWidth,behavior:'smooth'});
  }
  function itemQty(q){
    if(!ui.item) return; ui.item.qty=Math.max(1,q|0||1);
    var it=items[ui.item.id], o=itemOpts(it).filter(function(o){return o.name===ui.item.opt})[0], m=root.querySelector('[data-imodal]');
    m.querySelector('[data-iqty]').value=ui.item.qty; if(!blocked(it.id)) m.querySelector('[data-add-item]').textContent='Add to quote · '+short(((o&&o.price)||it.price)*ui.item.qty);
  }

  /* Sign details (DRAFT, Dec 14, v3): custom signs (items with custom_panels) get a "Customize your sign" button in
     the item popup. It opens the details: text for each panel, font, lettering color, and (custom_box) box color.
     custom_preview "two-panel" draws a live preview of the sign with the customer's text, font and colors.
     The details travel with that line in the quote (line.custom) and print under it in the request. All optional. */
  var SIGN_FONTS=['Playfair Display (classic serif, as in our photos)','Cormorant Garamond (soft serif)','Cinzel (Roman capitals)','Classic mix (serif with script "and")','Great Vibes (script)','Pinyon Script (formal calligraphy)','Parisienne (soft script)','Montserrat (modern sans serif)','Other'];
  var SIGN_COLORS=['Gold','Rose gold','Silver','Champagne','Copper','Black','White','Ivory','Blush','Sage','Dusty blue','Navy','Burgundy','Emerald','Other'];
  var FONT_CSS={'Playfair Display (classic serif, as in our photos)':"'Playfair Display',Georgia,serif",'Cormorant Garamond (soft serif)':"'Cormorant Garamond',Georgia,serif",
    'Cinzel (Roman capitals)':"'Cinzel',Georgia,serif",'Classic mix (serif with script \"and\")':"'Playfair Display',Georgia,serif",'Great Vibes (script)':"'Great Vibes',cursive",
    'Pinyon Script (formal calligraphy)':"'Pinyon Script',cursive",'Parisienne (soft script)':"'Parisienne',cursive",'Montserrat (modern sans serif)':"'Montserrat',Arial,sans-serif"};
  var INK={'Gold':'#b78d39','Rose gold':'#b97a6a','Silver':'#9a9da1','Champagne':'#c2a46d','Copper':'#a85d2e','Black':'#1f1d1b','White':'#ffffff','Ivory':'#efe7d2',
    'Blush':'#d9a5a0','Sage':'#8a9f77','Dusty blue':'#7d96ab','Navy':'#1f2f4d','Burgundy':'#6b1f2a','Emerald':'#1f5f46'};
  var BOX_NAMES={'sage':'#9caf88','sage green':'#9caf88','blush':'#e8c4c0','blush pink':'#e8c4c0','dusty rose':'#c99a9a','dusty blue':'#8da4b8','navy':'#1f2f4d','navy blue':'#1f2f4d',
    'ivory':'#f6f1e3','cream':'#f3ecdc','champagne':'#e9d9b9','beige':'#e6d8c3','taupe':'#a8988a','burgundy':'#6b1f2a','wine':'#6b1f2a','emerald':'#1f5f46','emerald green':'#1f5f46',
    'terracotta':'#c46f4f','mauve':'#b48a9a','lavender':'#c8b8dc','lilac':'#c8a2c8','gold':'#c9a227','black':'#1f1d1b','white':'#ffffff','gray':'#9a9a9a','grey':'#9a9a9a','light pink':'#f4d6d8','baby blue':'#bcd6ea','olive':'#7d7f4a','forest green':'#2f4f3a','chocolate':'#5a3b2e','brown':'#6b4a36'};
  function panelsOf(i){var p=(i&&i.custom_panels)||[];return typeof p==='string'?p.split('|').map(function(x){return x.trim()}).filter(Boolean):p}
  function czFontLink(fam){var id='mmcz-'+fam.replace(/\W+/g,'-'); if(document.getElementById(id)) return;
    var l=document.createElement('link'); l.id=id; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(fam).replace(/%20/g,'+').replace(/%3A/gi,':').replace(/%40/g,'@').replace(/%3B/gi,';')+'&display=swap'; document.head.appendChild(l)}
  function czHtml(it,open){
    var ex=it.custom_examples||[], fonts=S.sign_fonts||SIGN_FONTS, colors=S.sign_colors||SIGN_COLORS;
    return '';
  }
  function czSideHtml(it){
    return it.custom_preview==='two-panel'?'<div class="czside" data-czside hidden><div class="czprev"><div class="tp"><div class="tp-boxtop" data-tpboxtop></div><div class="tp-tall"><div class="tp-acr tp-acr-t"><span class="tp-tx tp-v" data-tp="0"></span><i class="tp-dot d1"></i><i class="tp-dot d2"></i><i class="tp-dot d3"></i><i class="tp-dot d4"></i></div></div>'+
      '<div class="tp-short"><div class="tp-acr tp-acr-s"><div class="tp-tx" data-tp="1"></div><i class="tp-dot d1"></i><i class="tp-dot d2"></i><i class="tp-dot d3"></i><i class="tp-dot d4"></i></div></div><div class="tp-box" data-tpbox></div></div></div>'+
      '<p class="note czpnote">Preview only.</p></div>':'';
  }
  function czHtml2(it,open){
    var ex=it.custom_examples||[], fonts=S.sign_fonts||SIGN_FONTS, colors=S.sign_colors||SIGN_COLORS;
    return '<div class="czwrap"><button type="button" class="btn ghost czbtn" data-cz-toggle aria-expanded="'+!!open+'">Personalize your sign</button>'+
      '<div class="icustom" data-cz'+(open?'':' hidden')+'><div class="czsec"><p class="czstep">1 · Wording &amp; lettering</p><p class="czh czh-lg">Make it yours.</p><p class="note">Share your preferred wording, fonts and colors below. We\'ll use these details to create a digital proof for your review before customization. You can request adjustments until you\'re happy with your design.</p>'+
      panelsOf(it).map(function(p,k){return '<div class="czpanel"><label>'+esc(p)+' wording<textarea data-czp="'+k+'" rows="'+(k?3:2)+'" placeholder="'+esc(ex[k]||'What should this panel say?')+'"></textarea></label>'+
        '<label>'+esc(p)+' lettering style<select data-czfont="'+k+'"><option value="">Select a lettering style</option>'+fonts.map(function(x){return '<option>'+esc(x)+'</option>'}).join('')+'</select></label>'+
        '<label data-czother="'+k+'" hidden>'+esc(p)+' lettering style name<input data-czfontname="'+k+'" placeholder="e.g. the font from your invitation"></label></div>'}).join('')+
      '<label>Lettering color<select data-czcolor><option value="">Choose a color</option>'+colors.map(function(x){return '<option>'+esc(x)+'</option>'}).join('')+'</select></label>'+
      '<label data-czcolorother hidden>Lettering color name<input data-czcolorname placeholder="e.g. terracotta, lavender"></label>'+
      '<label>Lettering notes <span class="opt">(optional)</span><textarea data-cznotes rows="2" placeholder="Want to mix fonts? e.g. names in Great Vibes, date in Playfair Display"></textarea></label></div>'+
      ((it.custom_paint||[]).length?'<div class="czsec czpaint"><p class="czstep">2 · Finishes</p><p class="czh czh-lg">Panel &amp; box colors</p>'+
        '<p class="note">Your sign comes standard with white panels and a white display box. Want a different look? Let us know which pieces you\'d like painted and your preferred colors. We\'ll follow up to confirm the details.</p>'+
        '<p class="czfee">Custom paint: '+short(czFee(it))+' per piece, added to your quote.</p>'+
        it.custom_paint.map(function(p,k){return '<label>'+esc(p)+' paint color <span class="opt">(optional)</span><input data-czpaint="'+k+'" placeholder="White (included)"></label>'}).join('')+'</div>':'')+
      '<p class="note czfinal">Your design details are a starting point. We\'ll share a final proof for your review and approval before customization.</p>'+
      '</div></div>';
  }
  function czRead(m,it){
    var c={}, any=false;
    panelsOf(it).forEach(function(p,k){var el=m.querySelector('[data-czp="'+k+'"]'),v=el?el.value.trim():''; if(v){c[p+' wording']=v;any=true}
      var font=czFontOf(m,k); if(font){c[p+' lettering style']=font==='Other'?(czFontName(m,k)||'Other (not named yet)'):font;any=true}});
    var co=m.querySelector('[data-czcolor]');
    var cn=m.querySelector('[data-czcolorname]'); if(co&&co.value){c['Lettering color']=co.value==='Other'?((cn&&cn.value.trim())||'Other (not named yet)'):co.value;any=true}
    var nt=m.querySelector('[data-cznotes]'); if(nt&&nt.value.trim()){c['Lettering notes']=nt.value.trim();any=true}
    (it.custom_paint||[]).forEach(function(p,k){var el=m.querySelector('[data-czpaint="'+k+'"]'),v=el?el.value.trim():''; if(v){c[p+' paint color']=v;any=true}});
    return any?c:null;
  }
  function czFontOf(m,k){return (m.querySelector('[data-czfont="'+k+'"]')||{}).value||''}
  function czFontName(m,k){return ((m.querySelector('[data-czfontname="'+k+'"]')||{}).value||'').trim()}
  function czFee(it){return +((it&&it.custom_paint_fee)||S.sign_paint_fee||75)}
  function czPainted(c){var n=0;for(var k in (c||{})) if(/ paint color$/.test(k)) n++;return n}
  function czPaintFee(l){return l.kind==='item'&&l.custom?czPainted(l.custom)*czFee(items[l.id])*(l.qty||1):0}
  function czLines(c){var out=[];for(var k in c) out.push(k+': '+String(c[k]).replace(/\s*\n\s*/g,' / '));return out}
  function czColor(v){var k=String(v||'').toLowerCase().replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim(); if(!k) return '';
    return BOX_NAMES[k]||BOX_NAMES[k.replace(/ (green|blue|pink|color|colour)$/,'')]||(window.CSS&&CSS.supports('color',k.replace(/ /g,''))?k.replace(/ /g,''):'')}
  function czFitLines(el){   // like the real sign: short lines (names) bigger, long lines (TO THE WEDDING OF, date) smaller
    var box=el.parentNode, W=box.clientWidth*0.66, H=box.clientHeight*0.84, ls=el.querySelectorAll('.tpl'); if(!W||!ls.length) return;
    el.style.fontSize='10px'; var sz=[].map.call(ls,function(l){l.style.fontSize='10px'; return 10*W/Math.max(1,l.offsetWidth)});
    var mn=Math.min.apply(null,sz);
    sz=sz.map(function(v,i){var t=ls[i].textContent.trim(); return t.length<=4?Math.min(v,mn*1.9):Math.min(v,mn*2.9)});
    var tot=sz.reduce(function(a,v){return a+v*1.55},0), f=tot>H?H/tot:1;
    [].forEach.call(ls,function(l,i){l.style.fontSize=(sz[i]*f).toFixed(1)+'px'});
  }
  function czFit(el){ if(el.querySelector('.tpl')) return czFitLines(el);var box=el.parentNode; if(!box.clientWidth) return; var s=Math.round(box.clientHeight*0.5);
    el.style.fontSize=s+'px'; while(s>5&&(el.offsetWidth>box.clientWidth*0.88||el.offsetHeight>box.clientHeight*0.88)){s-=1;el.style.fontSize=s+'px'}}
  function czPrev(){
    var m=root.querySelector('[data-imodal]'); if(!m||!ui.item) return; var it=items[ui.item.id], pv=m.querySelector('.tp'), pz=m.querySelector('[data-cz]'); if(!pv||!pz) return;
    var on=!pz.hidden, side=m.querySelector('[data-czside]'), g=m.querySelector('[data-igal]'), col=m.querySelector('.icol');
    if(side) side.hidden=!on; if(g) g.hidden=on; if(col) col.classList.toggle('czon',on); if(!on) return;
    var ex=(it.custom_examples||[]).map(function(x){return String(x).replace(/^e\.g\.\s*/i,'')});
    ['Playfair Display','Cormorant Garamond:wght@500','Cinzel','Great Vibes','Pinyon Script','Parisienne','Montserrat'].forEach(czFontLink);
    var csel=(m.querySelector('[data-czcolor]')||{}).value||'', ink=csel==='Other'?(czColor((m.querySelector('[data-czcolorname]')||{}).value)||INK.Gold):(INK[csel]||INK.Gold);
    [0,1].forEach(function(k){var el=pv.querySelector('[data-tp="'+k+'"]'),ta=m.querySelector('[data-czp="'+k+'"]'),v=(ta&&ta.value.trim())||ex[k]||'';
      var fsel=czFontOf(m,k), fname=czFontName(m,k), fam=FONT_CSS[fsel]||FONT_CSS['Playfair Display (classic serif, as in our photos)'];
      if(fsel==='Other'&&fname){czFontLink(fname); fam="'"+fname.replace(/['"\\]/g,'')+"',Georgia,serif"}
      if(k===1&&!(ta&&ta.value.trim())) v=v.replace(/^(To the wedding of)\s+(.+?)\s+(and)\s+(.+?),\s*(.+)$/i,'$1\n$2\n$3\n$4\n$5');
      var h=esc(v); if(/^Classic mix/.test(fsel)) h=h.replace(/(^|\s)(and|&amp;)(?=\s|$)/gi,'$1<span style="font-family:\'Great Vibes\',cursive;text-transform:none;font-size:1.45em;line-height:.8">$2</span>');
      if(k===1) h=h.split('\n').map(function(x){return '<span class="tpl">'+(x||'&nbsp;')+'</span>'}).join('');
      el.innerHTML=h; el.style.fontFamily=fam; el.style.fontWeight='400'; el.style.opacity=1;
      el.style.color=ink;   // flat lettering like the photo: no shine, no shadow (Lola, Dec 15)
      el.style.textShadow=/^#(fff|ffffff|efe7d2)$/i.test(ink)?'0 0 1px rgba(0,0,0,.35)':'none'});
    var parts=[pv.querySelector('.tp-tall'),pv.querySelector('.tp-short'),pv.querySelector('[data-tpbox]')];   // custom_paint order: tall, short, box
    parts.forEach(function(el,k){var inp=m.querySelector('[data-czpaint="'+k+'"]'); el.style.background=czColor(inp&&inp.value)||'#fbfaf7'});
    pv.querySelector('[data-tpboxtop]').style.background=parts[2].style.background;
    [].forEach.call(pv.querySelectorAll('.tp-tx'),czFit);
    var nPaint=[0,1,2].filter(function(k){var inp=m.querySelector('[data-czpaint="'+k+'"]');return inp&&inp.value.trim()}).length, ab=m.querySelector('[data-add-item]');
    if(ab&&!ab.disabled) ab.textContent='Add to quote · '+short((it.price+nPaint*czFee(it))*(ui.item.qty||1));
    if(document.fonts&&!czPrev._w){czPrev._w=1;document.fonts.ready.then(function(){czPrev._w=0;[].forEach.call(pv.querySelectorAll('.tp-tx'),czFit)})}
  }
  document.addEventListener('change',function(e){var t=e.target; if(!t.closest||!t.closest('.mmrc .icustom')) return;
    if(t.hasAttribute('data-czfont')){var o=t.closest('.icustom').querySelector('[data-czother="'+t.getAttribute('data-czfont')+'"]'); if(o) o.hidden=t.value!=='Other'}
    if(t.hasAttribute('data-czcolor')){var o2=t.closest('.icustom').querySelector('[data-czcolorother]'); if(o2) o2.hidden=t.value!=='Other'}
    czPrev()});
  window.addEventListener('resize',function(){clearTimeout(czPrev._r);czPrev._r=setTimeout(czPrev,150)});
  document.addEventListener('input',function(e){var t=e.target; if(t.closest&&t.closest('.mmrc .icustom')){clearTimeout(czPrev._t);czPrev._t=setTimeout(czPrev,120)}});
  function openItem(card,from){
    var s=card.querySelector('[data-opt]'), q=card.querySelector('.row input');
    ui.item={id:card.dataset.id,opt:s?s.value:'',qty:Math.max(1,(q&&q.value|0)||1),from:from};
    renderItem(); root.querySelector('[data-imodal] .x').focus();
  }
  function closeItem(){var f=ui.item&&ui.item.from; ui.item=null; renderItem(); if(f&&f.isConnected) f.focus({preventScroll:true})}
  function scrim(){root.querySelector('[data-scrim]').hidden=!ui.open&&!ui.modal&&!ui.item}
  function lock(){document.documentElement.classList.toggle('mmrc-lock',!!(ui.item||ui.modal||ui.open))}
  /* Elfsight cookie banner sits on top of everything at the bottom of the screen. While it shows,
     end the quote drawer just above it so the Request button stays tappable. */
  var gapTimer, banner;
  function findBanner(r){try{var e=r.querySelector('[class*="cookie-consent-widget-cont"]');if(e)return e;var all=r.querySelectorAll('*');for(var i=0;i<all.length;i++){if(all[i].shadowRoot){var f=findBanner(all[i].shadowRoot);if(f)return f}}}catch(x){}return null}
  function cookieGap(){
    var d=root.querySelector('[data-drawer]'); clearInterval(gapTimer);
    function set(){var gap=0;try{if(!banner||!banner.isConnected)banner=findBanner(document);if(banner){var rc=banner.getBoundingClientRect();if(rc.height>0&&rc.top<innerHeight&&rc.bottom>=innerHeight-4)gap=Math.round(innerHeight-rc.top)}}catch(x){}d.style.bottom=ui.open&&gap?gap+'px':'';var fb=root.querySelector('[data-fab]');fb.style.bottom=gap?gap+12+'px':'';root.style.setProperty('--mmrc-gap',gap+'px');if(gap)seen=true;tries++;if(!ui.open&&!gap&&(seen||tries>20))clearInterval(gapTimer)}
    var seen=false,tries=0;set();if(ui.open||!root.querySelector('[data-fab]').hidden)gapTimer=setInterval(set,1000);
  }

  function render(){renderTop();renderCatalog();renderCart();renderModal();renderItem();renderQuick()}

  /* Quick request (Dec 3 draft): a short form for shoppers who aren't ready to build a full quote.
     Mount: <div data-mmrc="quick"></div>. Sends action "quick" to the quote handler, which adds a
     New row to Quote requests and emails hello@. GA4 generate_lead form_name rental_quote_quick,
     so the Ads "Cart quote request" goal (form_name contains rental_quote) counts it too. */
  function helpHtml(cart){
    /* cart: true = inside Your quote. With no items there, it asks what they need (mt). */
    var mt=cart&&!lines.length, full=cart&&!mt, h=ui.help||{}, v=function(k){return esc(h[k]||'')};
    return '<div class="helpbox"><details class="help'+(cart?' incart':'')+'" data-help'+(mt?' data-mt':'')+((mt?ui.helpOpenMt:cart&&ui.helpOpen)?' open':'')+'><summary><div>'+(full?
      '<b>Rather have us finish this for you?</b><span class="sub">Leave your contact info and event date, and we\'ll take it from here.</span><span class="hbtn">Finish My Quote for Me</span>':
      '<b>Want us to build your quote for you?</b><span class="sub">Send us your date and a rough list, and we\'ll put it together.</span><span class="hbtn">Build My Quote for Me</span>')+'</div></summary>'+
      '<form novalidate data-quick'+(cart?' data-incart':'')+'>'+
      '<div class="two"><label>First name<input name="first_name" autocomplete="given-name" value="'+(cart?v('first_name'):'')+'"></label>'+
      '<label>Phone<input name="phone" type="tel" autocomplete="tel" value="'+(cart?v('phone'):'')+'"></label></div>'+
      '<label>Email<input name="email" type="email" autocomplete="email" value="'+(cart?v('email'):'')+'"></label>'+
      '<label>Event date<input name="date" type="date" min="'+minDate+'" value="'+(cart?esc(h.date||ev.from||''):'')+'"></label>'+
      (full?'<p class="note">We\'ll get the items in your quote and send you your total.</p>':
        '<label>What do you need?<textarea name="needs" rows="3" placeholder="e.g. 40 chairs, 5 round tables, white tablecloths">'+(cart?v('needs'):'')+'</textarea></label>'+(cart?'':'<p class="note" data-helpnote hidden></p>'))+
      '<p class="err" data-err role="alert"></p><button class="btn" type="submit">'+(full?'Send My Items':'Send My List')+'</button>'+
      (full?'<button type="button" class="back" data-helpback>I\'ll fill it out myself</button>':'')+'</form></details><p class="helpcall">Or call or text <a href="tel:+19362445270">(936) 244-5270</a></p></div>';
  }
  function itemsText(){return lines.map(function(l){return l.kind==='pkg'?pkgs[l.id].name:l.qty+' × '+items[l.id].name+(l.opt?' ('+l.opt+')':'')}).join('\n')+'\nEstimated rentals on the website: '+money(totals().rentals)+(ev.street?'\nAddress entered so far: '+addrStr():'')}
  function helpNote(){$all('.mmrc [data-helpnote]').forEach(function(el){el.hidden=!lines.length;el.textContent=lines.length?'We\'ll also get the items already in your quote.':''})}
  function renderQuick(){mounts('quick').forEach(function(m){if(!m.querySelector('[data-quick]')&&!m.querySelector('.msg'))m.innerHTML=helpHtml(false)});helpNote()}
  document.addEventListener('toggle',function(e){if(e.target.matches&&e.target.matches('.mmrc .help.incart')&&e.target.isConnected)ui[e.target.hasAttribute('data-mt')?'helpOpenMt':'helpOpen']=e.target.open},true);
  document.addEventListener('input',function(e){var f=e.target.closest&&e.target.closest('.mmrc [data-incart]');if(f&&e.target.name){ui.help=ui.help||{};ui.help[e.target.name]=e.target.value}});
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-helpback]');if(b)b.closest('details').open=false});
  function submitQuick(form){
    var err=form.querySelector('[data-err]'), f={};
    [].forEach.call(form.elements,function(el){if(el.name)f[el.name]=String(el.value).trim()});
    var inCart=form.hasAttribute('data-incart');
    var had=lines.length>0;
    if(had){ f.method=ev.method; f.needs=(inCart||!f.needs?'':f.needs+'\n\nItems already in their quote:\n')+itemsText()+(inCart&&ui.help&&ui.help.needs?'\n\nThey also typed: '+ui.help.needs:'') }
    var miss=[]; if(!f.first_name)miss.push('first name'); if(!f.phone)miss.push('phone'); if(!f.email)miss.push('email'); if(!f.date)miss.push('event date'); if(!f.needs)miss.push('list of what you need');
    if(miss.length){err.textContent='Please add your '+miss.join(', ')+'.';return}
    if(f.date<minDate){err.textContent='The earliest date we can take online is '+pretty(minDate)+'. For sooner, call or text us.';return}
    if(f.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)){err.textContent='Please check your email address.';return}
    var src=null; try{src=JSON.parse(localStorage.getItem('mm-src-v1')||'null'); if(src&&Date.now()-src.t>90*864e5)src=null}catch(e){}
    var payload={action:'quick',submitted:new Date().toISOString(),page:location.href,form:f,source:src?{channel:src.c,detail:src.d,landing:src.l}:{channel:'Direct',detail:'',landing:''}};
    var btn=form.querySelector('button[type=submit]'); btn.disabled=true; btn.textContent='Sending…'; err.textContent='';
    function done(){
      try{ if(typeof window.gtag==='function') window.gtag('event','generate_lead',{form_name:'rental_quote_quick',value:1,currency:'USD'}) }catch(e){}
      if(inCart){ ui.sent='<strong>Thank you, '+esc(f.first_name)+'!</strong><br>We have your '+(had?'items':'list')+' and your event date, '+esc(pretty(f.date))+'. We\'ll be in touch at '+esc(f.phone)+' or '+esc(f.email)+' with your quote.'; ui.help=null; ui.helpOpen=ui.helpOpenMt=false; lines=[]; save(); render(); return }
      if(had){ lines=[]; save(); render() }
      form.closest('.help').outerHTML='<div class="msg"><strong>Thank you, '+esc(f.first_name)+'!</strong><br>We got your request for '+esc(pretty(f.date))+'. We\'ll be in touch at '+esc(f.phone)+(f.email?' or '+esc(f.email):'')+' with your quote.</div>';
    }
    if(S.quote_endpoint){
      fetch(S.quote_endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)})
        .then(function(r){return r.json()}).then(function(j){if(j&&j.ok) done(); else throw 0})
        .catch(function(){btn.disabled=false;btn.textContent=inCart&&had?'Send My Items':'Send My List';err.textContent='Something went wrong sending your request. Please try again, or call or text us.'});
    } else { console.log('[mmrc] preview mode, quick request not sent:',payload); done() }
  }

  function showOutside(){
    var a=root.querySelector('[data-alert]');
    a.querySelector('.ab').innerHTML='<h2>'+esc(S.outside_area_title)+'</h2><p>'+esc(S.outside_area_text)+'</p>'+
      '<div class="arow"><button type="button" class="btn" data-alert-pickup>Switch to pickup</button><button type="button" class="btn ghost" data-alert-close>Change the address</button></div>';
    a.hidden=false; root.querySelector('[data-scrim]').hidden=false; a.querySelector('button').focus();
  }
  function closeAlert(){root.querySelector('[data-alert]').hidden=true; scrim()}

  /* ---------- actions ---------- */
  function tryLines(next,okMsg){
    // Lola (Nov 17): never block a quantity. Requests over what she owns arrive flagged "Short" in the Availability column.
    lines=next; save(); renderCart(); if(okMsg) toast(okMsg); return true;
  }
  function addItem(id,opt,qty,custom){
    qty=Math.max(1,qty|0); var next=lines.map(function(l){return Object.assign({},l)});
    var l=custom?null:next.filter(function(l){return l.kind==='item'&&l.id===id&&l.opt===opt&&!l.custom})[0];
    if(l) l.qty+=qty; else next.push(custom?{kind:'item',id:id,opt:opt||'',qty:qty,custom:custom}:{kind:'item',id:id,opt:opt||'',qty:qty});
    if(tryLines(next,'Added to your quote')){var it0=items[id]; track('add_to_cart',{value:Math.round(unitPrice({id:id,opt:opt||''})*qty*100)/100,items:[{item_id:id,item_name:it0?it0.name:id,item_variant:opt||'',quantity:qty}]}); return true}
    {
      // add as many as fit
      for(var q=qty-1;q>0;q--){var n2=lines.map(function(l){return Object.assign({},l)});var l2=n2.filter(function(l){return l.kind==='item'&&l.id===id&&l.opt===opt})[0]; if(l2) l2.qty+=q; else n2.push({kind:'item',id:id,opt:opt||'',qty:q}); if(!overflows(n2).length){lines=n2;save();renderCart();toast('Added '+q+'. Need more? Ask in the notes.');return true}}
      return false;
    }
  }
  function setLine(n,q){
    var next=lines.map(function(l){return Object.assign({},l)}); if(!next[n]) return;
    next[n].qty=Math.max(1,q|0||1);
    if(!tryLines(next)) renderCart();
  }
  function lookup(){
    if(ev.method!=='Delivery'||!ev.street||!ev.city||!/^\d{5}/.test(ev.zip)) {refreshTotals();return}
    var a=addrStr(); if(ev.milesFor===a&&ev.miles!=null){refreshTotals();return}
    if(!S.quote_endpoint){refreshTotals(); if(testMiles&&+testMiles>DL.max_miles) showOutside(); return}
    ui.looking=true; ui.lookErr=''; refreshTotals();
    fetch(S.quote_endpoint+'?action=distance&address='+encodeURIComponent(a)).then(function(r){return r.json()}).then(function(j){
      ui.looking=false; if(j&&j.ok){ev.miles=j.miles;ev.milesFor=a;save(); if(j.miles>DL.max_miles) showOutside()} else ui.lookErr='We couldn\'t find that address. Check it, or send your request and we\'ll confirm delivery.';
      refreshTotals();
    }).catch(function(){ui.looking=false;ui.lookErr='We couldn\'t check the distance right now. Send your request and we\'ll confirm delivery.';refreshTotals()});
  }

  /* ---------- address suggestions ---------- */
  var acTimer=null, acSeq=0;
  function acBox(inp){return inp.parentNode.querySelector('.acl')}
  function acHide(inp){var b=acBox(inp);if(b){b.hidden=true;b.innerHTML=''} inp.setAttribute('aria-expanded','false'); inp._ac=null}
  function acSuggest(inp){
    var q=inp.value.trim(); clearTimeout(acTimer);
    if(!S.quote_endpoint||q.length<5||!/\d/.test(q)){acHide(inp);return}
    acTimer=setTimeout(function(){
      var my=++acSeq;
      fetch(S.quote_endpoint+'?action=suggest&q='+encodeURIComponent(q)).then(function(r){return r.json()}).then(function(j){
        if(my!==acSeq||!inp.isConnected||inp.value.trim()!==q) return;
        var list=(j&&j.ok&&j.results)||[]; if(!list.length){acHide(inp);return}
        inp._ac=list; var b=acBox(inp);
        b.innerHTML=list.map(function(a,i){return '<button type="button" role="option" class="aco" data-ac="'+i+'">'+esc(a.label)+'</button>'}).join('');
        b.hidden=false; inp.setAttribute('aria-expanded','true');
      }).catch(function(){acHide(inp)});
    },350);
  }
  function acPick(inp,a){
    ev.street=a.street; if(a.city) ev.city=a.city; if(a.zip) ev.zip=a.zip; save(); acHide(inp);
    $all('.mmrc [data-ev=street]').forEach(function(x){x.value=ev.street});
    $all('.mmrc [data-ev=city]').forEach(function(x){x.value=ev.city});
    $all('.mmrc [data-ev=zip]').forEach(function(x){x.value=ev.zip});
    if(!a.exact) inp.focus(); else { lookup(); if(!a.city){var cf=inp.closest('.mmrc').querySelector('[data-ev=city]'); if(cf) cf.focus()} }
  }

  function summary(f,t){
    var out=lines.map(function(l){
      if(l.kind==='pkg'){var p=pkgs[l.id];return p.name+' = '+money(linePrice(l))+'\n   '+p.choices.map(function(c){return c.label+': '+pickName(c,l.sel)}).join('\n   ')}
      var i=items[l.id]; return l.qty+' × '+i.name+(l.opt?' ('+l.opt+')':'')+(perDay(l)&&days()>1?', '+days()+' days':'')+' = '+money(linePrice(l))+(l.custom?'\n   '+czLines(l.custom).join('\n   '):(panelsOf(i).length?'\n   Sign details: to be sent later':''));
    });
    var d=t.delivery, del=ev.method==='Pickup'?'Pickup at '+(S.pickup_address||''):('Delivery to '+addrStr()+': '+(d.state==='ok'?money(d.fee)+' ('+d.miles.toFixed(1)+' mi)':'to confirm'));
    if(t.delivery.waived) del+=' (was '+money(t.delivery.waived)+', waived with '+t.promo.p.code+')';
    return out.join('\n')+'\n\nRentals: '+money(t.rentals)+(t.services?'\nSetup services: '+money(t.services):'')+(t.finishes?'\nCustom paint: '+money(t.finishes):'')+(t.discount?'\nDiscount ('+t.promo.p.code+'): -'+money(t.discount):'')+'\n'+del+'\nTax: '+money(t.tax)+'\nEstimated total with tax: '+money(t.total)+
      '\n\nRental period: '+pretty(ev.from)+' to '+pretty(ev.until)+' ('+days()+(days()>1?' days':' day')+')'+'\nName: '+f.name+'\nPhone: '+f.phone+'\nEmail: '+f.email+
      (f.pickup_time?'\nPreferred pickup: '+pretty(ev.from)+' at '+clock(f.pickup_time):'')+(f.return_time?'\nPreferred return: '+pretty(ev.until)+' at '+clock(f.return_time):'')+(f.start_time?'\nEvent start: '+f.start_time:'')+(f.delivery_window?'\nDelivery window: '+f.delivery_window:'')+(f.setup_location?'\nSetup location: '+f.setup_location:'')+(f.setup_surface?'\nSurface: '+f.setup_surface:'')+(f.delivery_notes?'\nDelivery instructions: '+f.delivery_notes:'')+
      (f.occasion?'\nOccasion: '+f.occasion:'')+(f.guests?'\nGuests: '+f.guests:'')+(f.promo?'\nPromo code: '+f.promo:'')+(f.notes?'\nNotes: '+f.notes:'')+'\nMarketing emails: '+(f.marketing?'yes':'no');
  }
  function submit(form){
    var err=form.querySelector('[data-err]'), f={};
    [].forEach.call(form.elements,function(el){if(!el.name)return; f[el.name]=el.type==='checkbox'?el.checked:String(el.value).trim()});
    var miss=[];
    if(!ev.from) miss.push('start date'); if(!ev.until) miss.push('end date');
    if(ev.method==='Delivery'){if(!ev.street)miss.push('street address');if(!ev.city)miss.push('city');if(!ev.zip)miss.push('ZIP')}
    f.name=((f.first_name||'')+' '+(f.last_name||'')).trim();
    if(!f.first_name)miss.push('first name'); if(!f.last_name)miss.push('last name'); if(!f.phone)miss.push('phone'); if(!f.email)miss.push('email');
    if(ev.method==='Delivery'&&!f.setup_location) miss.push('setup location');
    if(ev.method==='Pickup'){if(!f.pickup_time)miss.push('pickup time');if(!f.return_time)miss.push('return time')}
    if(miss.length){err.textContent='Please add your '+miss.join(', ')+'.';return}
    if(ev.until<ev.from){err.textContent='The end date is before the start date.';return}
    if(ev.from<minDate){err.textContent='The earliest start date we can take online is '+pretty(minDate)+'. For sooner, call or text us.';return}
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)){err.textContent='Please check your email address.';return}
    if(!f.terms){err.textContent='Please agree to the Rental Terms & Conditions.';return}
    if(ev.method==='Delivery'&&totals().delivery.state==='far'){showOutside();return}
    var iss=issues(); if(iss.length){err.textContent=iss[0];return}
    var t=totals(); f.promo=t.promo&&t.promo.ok?t.promo.p.code:(ev.promo?ev.promo+' (not applied)':''); f.from=ev.from; f.until=ev.until; f.method=ev.method; if(ev.method==='Pickup'){ f.pickup_address=S.pickup_address||''; f.pickup_when=pretty(ev.from)+' at '+clock(f.pickup_time); f.return_when=pretty(ev.until)+' at '+clock(f.return_time); } f.street=ev.street; f.city=ev.city; f.zip=ev.zip;
    var src=null; try{src=JSON.parse(localStorage.getItem('mm-src-v1')||'null'); if(src&&Date.now()-src.t>90*864e5)src=null}catch(e){}
    var payload={submitted:new Date().toISOString(),page:location.href,form:f,source:src?{channel:src.c,detail:src.d,landing:src.l}:{channel:'Direct',detail:'',landing:''},
      lines:lines.map(function(l){var name=l.kind==='pkg'?pkgs[l.id].name:items[l.id].name;return {kind:l.kind,id:l.id,option:l.opt||'',choices:l.sel||null,qty:l.qty||1,amount:linePrice(l),text:(l.kind==='pkg'?name+' ['+pkgs[l.id].choices.map(function(c){return pickName(c,l.sel)}).join(', ')+']':l.qty+' × '+name+(l.opt?' ('+l.opt+')':'')+(perDay(l)&&days()>1?', '+days()+' days':''))+' = '+money(linePrice(l))}}),
      totals:{rentals:t.rentals,services:t.services+(t.finishes||0),finishes:t.finishes||0,discount:t.discount,delivery_waived:t.delivery.waived||0,delivery:t.delivery.fee,miles:t.delivery.miles||null,tax:t.tax,total:t.total},summary:summary(f,t),
      usage:(function(){var u=usage(lines),out=[];for(var k in u){var p=k.split('|'),own=stockOf(p[0],p[1]);if(isFinite(own))out.push({key:k,name:label(k),qty:u[k],owned:own})}return out})()};
    var btn=form.querySelector('button[type=submit]'); btn.disabled=true; btn.textContent='Sending…'; err.textContent='';
    function done(){
      /* GA4: one generate_lead per quote request, sent only after the quote handler answers ok.
         Uses the GA4 tag Squarespace already loads. form_name rental_quote tells it apart from the
         inquiry and proposal forms. value = estimated total with tax. No personal data. */
      try{ if(typeof window.gtag==='function') window.gtag('event','generate_lead',{form_name:'rental_quote',value:Math.round(t.total*100)/100,currency:'USD',fulfillment:ev.method==='Pickup'?'pickup':'delivery'}) }catch(e){}
      var td=new Date(),today=td.getFullYear()+'-'+('0'+(td.getMonth()+1)).slice(-2)+'-'+('0'+td.getDate()).slice(-2);
      ui.sent='<strong>Thank you, '+esc(f.name.split(' ')[0])+'!</strong><br>Your request for '+esc(pretty(ev.from))+(ev.until!==ev.from?' to '+esc(pretty(ev.until)):'')+' is in. Estimated total: '+money(t.total)+'.<br>'+(ev.from===today
        ?'Since your event is today, we can\'t guarantee availability. We\'ll check right away and let you know at '+esc(f.email)+' or by phone as soon as possible.'
        :'We\'ll confirm availability and email your finalized quote to '+esc(f.email)+'.');
      lines=[];save();render();
    }
    if(S.quote_endpoint){
      fetch(S.quote_endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)})
        .then(function(r){return r.json()}).then(function(j){if(j&&j.ok) done(); else throw 0})
        .catch(function(){btn.disabled=false;btn.textContent='Request My Rentals';err.innerHTML='Something went wrong sending your request.'+(S.fallback_email?' <a href="mailto:'+esc(S.fallback_email)+'?subject='+encodeURIComponent('Rental quote request')+'&body='+encodeURIComponent(payload.summary)+'">Email it to us instead</a>.':' Please try again.')});
    } else {
      console.log('[mmrc] preview mode, request not sent:',payload);
      ui.sent='<strong>Preview mode.</strong> Nothing was sent because quote requests aren\'t turned on yet. This is what you would receive:<pre style="white-space:pre-wrap;font-size:.8rem;margin-top:10px">'+esc(payload.summary)+'</pre>';
      lines=[];save();render();
    }
  }

  document.addEventListener('mousedown',function(e){
    var o=e.target.closest&&e.target.closest('.aco'); if(!o) return;
    e.preventDefault(); var inp=o.closest('.ac').querySelector('input'); if(inp&&inp._ac) acPick(inp,inp._ac[+o.dataset.ac]);
  });
  document.addEventListener('focusout',function(e){var t=e.target; if(t.dataset&&t.dataset.ev==='street') setTimeout(function(){acHide(t)},150)});
  document.addEventListener('keydown',function(e){
    if(e.key==='Enter'&&e.target.hasAttribute&&e.target.hasAttribute('data-promo-input')){e.preventDefault();ev.promo=(e.target.value||'').trim().toUpperCase();save();refreshTotals();return}
    var t=e.target; if(!t.dataset||t.dataset.ev!=='street'||!t._ac) return;
    var b=acBox(t), opts=[].slice.call(b.querySelectorAll('.aco')), cur=opts.findIndex(function(o){return o.classList.contains('on')});
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault(); if(cur>-1)opts[cur].classList.remove('on'); cur=e.key==='ArrowDown'?Math.min(opts.length-1,cur+1):Math.max(0,cur-1); opts[cur].classList.add('on')}
    else if(e.key==='Enter'&&cur>-1){e.preventDefault(); acPick(t,t._ac[cur])}
    else if(e.key==='Escape'){acHide(t)}
  });
  document.addEventListener('click',function(e){
    var t=e.target.closest('button'); if(!t||!t.closest('.mmrc')) return;
    var c=t.closest('.card');
    if(t.hasAttribute('data-alert-pickup')){closeAlert();ev.method='Pickup';save();renderTop();renderCart();return}
    if(t.hasAttribute('data-alert-close')){closeAlert();var st=document.querySelector('.mmrc [data-ev=street]');if(st)st.focus();return}
    if(t.hasAttribute('data-promo-apply')){var pi=t.parentNode.querySelector('[data-promo-input]');ev.promo=(pi.value||'').trim().toUpperCase();save();refreshTotals();return}
    if(t.hasAttribute('data-promo-remove')){ev.promo='';save();refreshTotals();return}
    if(t.dataset.method){ev.method=t.dataset.method;save();renderTop();renderCart();lookup();return}
    if(t.classList.contains('cat')){var cm=t.closest('[data-mmrc]');cm._cat=t.dataset.cat;renderList(cm);return}
    if(c&&t.dataset.cstep){cardStep(c,+t.dataset.cstep);return}
    if(c&&t.hasAttribute('data-open-item')){openItem(c,t);return}
    if(ui.item&&t.closest('[data-imodal]')){
      if(t.dataset.iopt!=null){var ib=root.querySelector('[data-imodal] .ib'),y2=ib.scrollTop;ui.item.opt=t.dataset.iopt;renderItem();ib.scrollTop=y2;var sel=root.querySelector('[data-imodal] [data-iopt][aria-checked="true"]');if(sel)sel.focus({preventScroll:true});return}
      if(t.dataset.gthumb!=null){galleryGo(+t.dataset.gthumb);return}
      if(t.dataset.gstep!=null){galleryGo(0,+t.dataset.gstep);return}
      if(t.dataset.iqd!=null){itemQty(ui.item.qty+(+t.dataset.iqd));return}
      if(t.hasAttribute('data-cz-toggle')){var pz=root.querySelector('[data-imodal] [data-cz]');pz.hidden=!pz.hidden;t.setAttribute('aria-expanded',!pz.hidden);ui.item.cz=!pz.hidden;czPrev();if(!pz.hidden){var f1=pz.querySelector('textarea');if(f1)f1.focus({preventScroll:true})}return}
      if(t.hasAttribute('data-add-item')){if(itemOpts(items[ui.item.id]).length>1&&!ui.item.opt){toast(chooseTxt(items[ui.item.id])+' first');var tg=root.querySelector('[data-imodal] .iopts');if(tg){tg.classList.add('need');tg.scrollIntoView({block:'nearest'})}return}var iq=root.querySelector('[data-imodal] [data-iqty]');ui.item.qty=Math.max(1,iq.value|0||1);if(addItem(ui.item.id,ui.item.opt||'',ui.item.qty,czRead(root.querySelector('[data-imodal]'),items[ui.item.id])))closeItem();return}
      if(t.classList.contains('x')){closeItem();return}
    }
    if(c&&(t.hasAttribute('data-inc')||t.hasAttribute('data-dec'))){var inp=c.querySelector('input');inp.value=Math.max(1,(inp.value|0)+(t.hasAttribute('data-inc')?1:-1));return}
    if(c&&t.hasAttribute('data-add')&&panelsOf(items[c.dataset.id]).length){openItem(c,t);ui.item.cz=true;renderItem();czPrev();var pz2=root.querySelector('[data-imodal] [data-cz] textarea');if(pz2)pz2.focus({preventScroll:true});return}
    if(c&&t.hasAttribute('data-add')){var s=c.querySelector('[data-opt]'),it=items[c.dataset.id];if(s&&!s.value){s.classList.add('need');s.focus();toast(chooseTxt(it)+' first');return}var only=(it.options||[]).filter(function(o){return o.stock>0});addItem(c.dataset.id,s?s.value:(only[0]&&only[0].name)||'',c.querySelector('input').value);return}
    if(c&&t.hasAttribute('data-open-pkg')){ui.modal={id:c.dataset.pkg,sel:{}};renderModal();root.querySelector('[data-modal] .x').focus();return}
    if(t.dataset.choice!=null&&t.dataset.val!=null&&ui.modal){var mm=root.querySelector('[data-modal]'),y=mm.scrollTop;ui.modal.sel[t.dataset.choice]=t.dataset.val;ui.modal.picked=ui.modal.picked||{};ui.modal.picked[t.dataset.choice]=1;renderModal();mm.scrollTop=y;return}
    if(t.dataset.openChoice!=null&&ui.modal){ui.modal.open=ui.modal.open===t.dataset.openChoice?null:t.dataset.openChoice;renderModal();var oc=root.querySelector('[data-modal] .ch:not(.closed)');if(oc)oc.scrollIntoView({block:'nearest'});return}
    if(t.dataset.nextChoice!=null&&ui.modal){var ks=pkgs[ui.modal.id].choices.map(function(c){return c.key}),ix=ks.indexOf(t.dataset.nextChoice);ui.modal.picked=ui.modal.picked||{};ui.modal.picked[t.dataset.nextChoice]=1;ui.modal.open=ks[ix+1]||null;renderModal();var nc=root.querySelector('[data-modal] .ch:not(.closed)')||root.querySelector('[data-add-pkg]');if(nc)nc.scrollIntoView({block:'nearest'});return}
    if(t.hasAttribute('data-add-pkg')){var miss=pkgs[ui.modal.id].choices.filter(function(c){return ui.modal.sel[c.key]==null})[0];if(miss){ui.modal.open=miss.key;renderModal();toast('Choose your '+miss.label.toLowerCase()+' first');var oc2=root.querySelector('[data-modal] .ch:not(.closed)');if(oc2)oc2.scrollIntoView({block:'nearest'});return}var next=lines.concat([{kind:'pkg',id:ui.modal.id,sel:Object.assign({},ui.modal.sel),qty:1}]);if(tryLines(next,'Package added to your quote')){track('add_to_cart',{value:+pkgs[ui.modal.id].price||0,items:[{item_id:ui.modal.id,item_name:pkgs[ui.modal.id].name,item_category:'package',quantity:1}]});ui.modal=null;renderModal()}return}
    if(t.hasAttribute('data-fab')){track('view_cart',{value:lines.length?Math.round(totals().total*100)/100:0,items_in_quote:count()});ui.open=true;if(ui.sent&&lines.length)ui.sent=null;renderCart();root.querySelector('[data-drawer] .x').focus();return}
    if(t.classList.contains('x')){if(t.closest('[data-modal]')){ui.modal=null;renderModal()}else{ui.open=false;if(ui.sent)ui.sent=null;renderCart()}return}
    if(t.dataset.rm!=null){lines.splice(+t.dataset.rm,1);save();renderCart();return}
    if(t.dataset.linc!=null){setLine(+t.dataset.linc,lines[+t.dataset.linc].qty+1);return}
    if(t.dataset.ldec!=null){setLine(+t.dataset.ldec,lines[+t.dataset.ldec].qty-1);return}
  });
  document.addEventListener('change',function(e){
    if(!e.target.closest||!e.target.closest('.mmrc')) return;
    var k=e.target.dataset.ev, el=e.target;
    if(el.dataset.choice!=null){ui.modal.sel[el.dataset.choice]=el.value;renderModal();return}
    if(el.hasAttribute('data-iqty')){itemQty(el.value);return}
    if(el.hasAttribute('data-opt')){el.classList.remove('need');var cd=el.closest('.card'),it=items[cd.dataset.id],o=(it.options||[]).filter(function(o){return o.name===el.value})[0],im=cd.querySelector('.ph img');if(o&&o.photo&&im)im.src=o.photo;else if(im)im.src=it.photo;return}
    if(k){ev[k]=el.value.trim();
      if(k==='from'&&ev.from&&(!ev.until||ev.until<ev.from)){ev.until=ev.from;ev.untilAuto=true}
      if(k==='until') ev.untilAuto=false;
      save();
      if(k==='from'||k==='until'){$all('.mmrc [data-ev=from]').forEach(function(x){x.value=ev.from});$all('.mmrc [data-ev=until]').forEach(function(x){x.value=ev.until;x.min=ev.from||minDate});$all('.mmrc .pd-from').forEach(function(x){x.textContent='('+(pretty(ev.from)||'start date')+')'});$all('.mmrc .pd-until').forEach(function(x){x.textContent='('+(pretty(ev.until)||'end date')+')'})}
      if(k==='street'||k==='city'||k==='zip') lookup();
      if(k==='from'||k==='until') renderCart();
      if(k==='from'&&anyPaused()){renderCatalog();renderItem();renderModal()}
      return}
    if(el.dataset.lq!=null) setLine(+el.dataset.lq,el.value);
  });
  document.addEventListener('input',function(e){
    if(!e.target.closest||!e.target.closest('.mmrc')) return;
    if(e.target.classList.contains('search')){var sm=e.target.closest('[data-mmrc]');sm._q=e.target.value;if(sm===navMount()&&sm._nav){sm._nav='';navUrl(sm,'replaceState')}renderList(sm);return}
    var k=e.target.dataset.ev;if(k==='street'||k==='city'||k==='zip'){ev[k]=e.target.value.trim();save(); if(k==='street') acSuggest(e.target)}});
  document.addEventListener('focusin',function(e){if(e.target.closest&&e.target.closest('.mmrc [data-form]'))track('begin_checkout',{value:lines.length?Math.round(totals().total*100)/100:0,items_in_quote:count()},true)});
  document.addEventListener('submit',function(e){if(e.target.matches('.mmrc [data-quick]')){e.preventDefault();submitQuick(e.target);return} if(!e.target.matches('.mmrc [data-form]'))return;e.preventDefault();submit(e.target)});
  root.querySelector('[data-scrim]').addEventListener('click',function(){closeAlert();ui.open=false;ui.modal=null;ui.item=null;renderCart();renderModal();renderItem()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ui.item){closeItem();return} if(ui.item&&(e.key==='ArrowLeft'||e.key==='ArrowRight')&&e.target.closest&&e.target.closest('[data-gtrack]')){e.preventDefault();galleryGo(0,e.key==='ArrowLeft'?-1:1);return} if(e.key==='Escape'&&(ui.open||ui.modal)){if(ui.modal){ui.modal=null;renderModal()}else{ui.open=false;renderCart()}}});
  navInit();
  render();
  navLand();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
