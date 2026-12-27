/* ?words=few   A second version of the room on a phone with fewer words. Nothing is taken out of the page: each word is still there for a screen reader
   and comes back under a keyboard. Only what is printed changes, and only on a phone held upright (.few.sliding in nav.css).
   Back            the C, as on the other pages
   Read it as text for a keyboard and a screen reader only
   Look closer     the site's own arrow, and the sentence beside it does the same
   a bare name     not printed (Jug. Plate.). A thing that has something to say still says it. ?words=few&names=on prints the names
   Close           the arrow, pointing back. A touch outside the drawing still closes
   Turn it back    not printed. Touching the drawing turns it, as it did */
(()=>{"use strict";
if(!/[?&]words=few\b/.test(location.search)||!window.ARROWS)return;
const root=document.documentElement,$=s=>document.querySelector(s);root.classList.add('few');if(/[?&]names=on\b/.test(location.search))root.classList.add('named');
const arrow=s=>`<svg class="ar" viewBox="${s==='left'?9:5} 0 243 150" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="${ARROWS[s][0]}"/></svg>`;
const dress=(b,more)=>{if(!b||b.dataset.few)return;b.dataset.few=1;const t=b.textContent;b.innerHTML='<span class="t"></span>'+more;b.firstChild.textContent=t};
const out=$('#out');dress(out,'<span class="cm" aria-hidden="true"></span>');out.setAttribute('aria-label','Company, home');
$('#more').classList.add('quiet');
dress($('#nx'),arrow('left'));
/* the foot: the last thing you can do is the arrow, and the sentence does the same */
const cap=$('#cap'),acts=$('#acts'),last=()=>[...acts.querySelectorAll('button')].pop();
new MutationObserver(()=>{const b=last();if(b){dress(b,arrow('right'));b.classList.add('go')}cap.classList.toggle('go',!!b)}).observe(acts,{childList:true});
cap.addEventListener('click',e=>{const b=last();if(b&&root.classList.contains('sliding')&&!e.target.closest('a,button'))b.click()});
/* close to one thing: touching the drawing turns it, so the words for that are not printed */
const nt=$('#nt');new MutationObserver(()=>{for(const b of nt.querySelectorAll('button'))if(/^Turn it/.test(b.textContent))b.classList.add('quiet')}).observe(nt,{childList:true,subtree:true});
})();
