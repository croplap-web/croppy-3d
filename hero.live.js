/* Croppy walks along the hero line (.s-block--fixed-banner::after) word by word to "كوبك", then drinks */
function heroHop(){var src=C3D+'croppy.glb';
 var s=document.querySelector('.s-block--fixed-banner');if(!s||s._hh)return;
 var cs=getComputedStyle(s,'::after');if(!cs.content||cs.content=='none'||cs.display=='none')return;
 var tx=cs.content.replace(/^["']|["']$/g,'');var ws=tx.split(/\s+/);if(ws.length<2)return;s._hh=1;
 var go=function(){
  var SR=s.getBoundingClientRect(),W=SR.width;if(W<200)return;
  var lh=parseFloat(cs.lineHeight)||28,pb=parseFloat(cs.paddingBottom)||0,fs=parseFloat(cs.fontSize)||18;
  var g=document.createElement('canvas').getContext('2d');g.font=cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
  var ls=parseFloat(cs.letterSpacing)||0,m=function(t){return g.measureText(t).width+ls*t.length;};
  var tot=m(tx),sp=m(' '),x=W/2+tot/2,xs=[];
  ws.forEach(function(w){var ww=m(w);xs.push(x-ww/2);x-=ww+sp;});
  var textTop=SR.height-pb-lh,feet=textTop+(lh-fs)/2-1,H=Math.round(fs*6.5);
  if(getComputedStyle(s).position=='static')s.style.position='relative';
  var h=document.createElement('span');h.className='c3h';h.style.cssText='position:absolute;left:0;width:'+W+'px;height:'+H+'px;top:'+Math.round(feet-H*.65)+'px;pointer-events:none;opacity:0;transition:opacity .4s;z-index:2';
  s.appendChild(h);
  c3lib().then(function(L){return L.mount(h,{src:src,action:'nod',idle:false,pass:true,walkSpeed:1.6,cupScale:2.1,camZ:H/(fs*2.9*.2493),camY:-1+.3*H/(fs*2.9)}).then(function(c){
   c.jumpTo(xs[0]);h.style.opacity=1;
   var endX=W/2-tot/2+fs*.35,pt=parseFloat(cs.paddingTop)||0,iconTop=SR.height-pb-lh-pt,up=fs*1.45,gy=iconTop+38-(feet-H*.65),d=fs*2.2,step=function(){c.walkTo(W/2+d,2).then(function(){return c.hang(W/2-d,W/2+17,gy);}).then(function(){return c.walkTo(endX,1);}).then(function(){c.sit(true);return new Promise(function(r){setTimeout(r,700);});}).then(function(){return c.act('coffee');}).then(function(){return c.act('wave');});};
   setTimeout(step,900);
  });}).catch(function(){h.remove();});
 };
 if(!('IntersectionObserver' in window))return go();
 var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();(window.requestIdleCallback||setTimeout)(go,{timeout:2000});}});io.observe(s);
}
