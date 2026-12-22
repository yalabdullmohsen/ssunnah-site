(function(){
var d=document,h=d.documentElement;h.classList.add('js');
var rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var io='IntersectionObserver' in window;
var rv=[].slice.call(d.querySelectorAll('.rv'));
if(io&&!rm){var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');o.unobserve(e.target)}})},{rootMargin:'0px 0px 15% 0px'});rv.forEach(function(x){o.observe(x)})}
else rv.forEach(function(x){x.classList.add('in')});
var imgs=[].slice.call(d.querySelectorAll('.rail .scr img'));
var sc=[].slice.call(d.querySelectorAll('.scene[data-i]')),cur=-1,tk=false;
function show(i){if(i===cur)return;cur=i;imgs.forEach(function(m,k){m.classList.toggle('on',k===i)})}
function sync(){tk=false;if(!sc.length||!imgs.length)return;var mid=innerHeight/2,best=0,bd=1e9;sc.forEach(function(s,k){var r=s.getBoundingClientRect(),c=r.top+r.height/2,dd=mid>=r.top&&mid<=r.bottom?0:Math.min(Math.abs(r.top-mid),Math.abs(r.bottom-mid));if(dd<bd||(dd===bd&&Math.abs(c-mid)<Math.abs(sc[best].getBoundingClientRect().top+sc[best].offsetHeight/2-mid))){bd=dd;best=k}});show(+sc[best].getAttribute('data-i'))}
function req(){sync()}
addEventListener('scroll',req,{passive:true});addEventListener('resize',req);addEventListener('load',sync);sync();
var bar=d.getElementById('bar'),g=d.getElementById('get'),last=d.querySelector('.last');
if(bar&&io&&g){var vis={g:true,l:false};function up(){bar.classList.toggle('on',!vis.g&&!vis.l)}
new IntersectionObserver(function(es){vis.g=es[0].isIntersecting;up()}).observe(g);
if(last)new IntersectionObserver(function(es){vis.l=es[0].isIntersecting;up()}).observe(last)}
})();