(function(){
var d=document,h=d.documentElement;h.classList.add('js');
var rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var io='IntersectionObserver' in window;
var rv=[].slice.call(d.querySelectorAll('.rv'));
if(io&&!rm){var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');o.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});rv.forEach(function(x){o.observe(x)})}
else rv.forEach(function(x){x.classList.add('in')});
var imgs=[].slice.call(d.querySelectorAll('.rail .scr img'));
function show(i){imgs.forEach(function(m,k){m.classList.toggle('on',k===i)})}
var sc=[].slice.call(d.querySelectorAll('.scene[data-i]'));
if(io&&imgs.length&&sc.length){var o2=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)show(+e.target.getAttribute('data-i'))})},{rootMargin:'-45% 0px -45% 0px'});sc.forEach(function(s){o2.observe(s)})}
var bar=d.getElementById('bar'),g=d.getElementById('get'),last=d.querySelector('.last');
if(bar&&io&&g){var vis={g:true,l:false};function up(){bar.classList.toggle('on',!vis.g&&!vis.l)}
new IntersectionObserver(function(es){vis.g=es[0].isIntersecting;up()}).observe(g);
if(last)new IntersectionObserver(function(es){vis.l=es[0].isIntersecting;up()}).observe(last)}
})();
