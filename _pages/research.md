---
title: "Research"
permalink: /research/
author_profile: true
# Keep your existing front matter if it differs (layout, sidebar settings).
# The page supplies its own <h1>; if your layout also prints the title,
# remove the <h1> below or set the layout to one that doesn't.
---
<style>
#abr{--ink:#16354a;--sea:#006d99;--blue:#00a0d1;color:var(--ink);font:17px/1.6 system-ui,sans-serif;background:white;padding:clamp(12px,3%,32px);max-width:950px;margin:auto}
#abr *{box-sizing:border-box}
#abr h1,#abr h2,#abr h3{color:inherit;font-family:Georgia,serif;font-weight:normal;line-height:1.15;letter-spacing:-.025em;border:0;padding:0;margin:10px 0 16px}
#abr h1{font-size:clamp(36px,5vw,54px)}
#abr h2{font-size:30px}
#abr h3{font-size:23px}
#abr p{margin:0 0 16px;font-size:inherit}
#abr small{font:bold 12px system-ui;letter-spacing:.14em;text-transform:uppercase;color:var(--sea)}
#abr a{color:var(--sea);font-weight:600;text-underline-offset:4px}
#abr h2{color:var(--sea)}
#abr h1:after{content:"";display:block;width:64px;height:4px;background:var(--blue);margin-top:16px}
#abr section{border-top:1px solid #cbdfea;margin-top:30px;padding-top:24px}
#abr figure[hidden]{display:none}#abr figure{display:block;background:#f2f9fd;border-radius:14px;padding:5%;margin:22px 0;width:100%;font-size:15px}
#abr svg{display:block;width:100%;height:auto;margin:10px 0}
#abr .controls{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
#abr button{background:#006d99;color:white;border:0;border-radius:6px;padding:10px 14px;cursor:pointer;font:600 14px system-ui}
#abr button:disabled{opacity:.65;cursor:default}
#abr input{width:100%;accent-color:var(--blue);margin:12px 0;cursor:pointer;padding:0}
#abr output{display:inline;font:600 16px system-ui;color:#006d99}
#abr details{border-bottom:1px solid #d7e5ef;padding:14px 0}
#abr summary{cursor:pointer;font-weight:600;color:var(--sea)}
#abr details p{margin:12px 0 0}
#abr .work{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:24px}
#abr .pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px;margin:12px 0}
#abr canvas{display:block;width:100%;height:270px;background:white;border-radius:8px}
#abr canvas[data-rd=canvas-map]{cursor:crosshair}
#abr figure label{display:flex;justify-content:space-between;gap:10px}
</style>
<div id="abr">
<h1>Research</h1>
<p>I develop statistical methods for learning from computer simulations and experimental data. Two questions guide much of my work. How much confidence can we place in a model’s predictions? And when collecting data is expensive, what should we measure next?</p>
<section>
<h2>Computer experiments and surrogate modeling</h2>
<p>Suppose you’re designing a water rocket. More water gives it more to push out, but leaves less compressed air to do the pushing. If each launch took a day to set up, which settings would you try first?</p>
<p>I study how to choose those runs and use them to predict what the simulator would produce at designs we haven’t tried. I use Gaussian processes and deep Gaussian processes to build these approximations, called <em>surrogate models</em>, and quantify uncertainty in their predictions.</p>
<p>A surrogate model can also suggest where to run next. <em>Bayesian optimization</em> chooses the run that is most likely to improve on the best result so far, trading off settings that look promising against settings the model knows little about.</p>
<figure id="rocket" data-rd-demo="rocket" hidden>
<h3>How far can a water rocket fly?</h3>
<p>Choose how much of the bottle to fill with water and the launch angle, then launch. The map shows a Gaussian process’s prediction of the distance for every setting, based only on the launches so far.</p>
<div class="pair">
<canvas data-rd="canvas-scene" role="img" aria-label="A water rocket on its launcher, with the flight paths of earlier launches"></canvas>
<canvas data-rd="canvas-map" role="img" aria-label="Gaussian process map of predicted distance by water amount and launch angle. Dots show launches; click to choose a setting."></canvas>
</div>
<div class="pair">
<div><label for="rkfill">Water in bottle <output data-rd-out="fill"></output></label><input id="rkfill" data-rd="fill" type="range" min="10" max="90" step="1" value="60"></div>
<div><label for="rkangle">Launch angle <output data-rd-out="angle"></output></label><input id="rkangle" data-rd="angle" type="range" min="10" max="80" step="1" value="65"></div>
</div>
<p data-rd="readout" aria-live="polite"></p>
<div class="controls"><button data-rd="launch" type="button">Launch</button><button data-rd="bo" type="button">Let Bayesian optimization choose</button><button data-rd="map-mode" type="button" aria-pressed="false">Show uncertainty</button><button data-rd="reset" type="button">Reset</button></div>
<p style="margin:15px 0 0">Click the map to try a setting. Then let Bayesian optimization choose. It marks its pick with ✕ and says whether it expects a longer flight or is exploring where the map is uncertain.</p>
</figure>
<details><summary>How the rocket example works</summary>
<p>The simulator models a 2-liter bottle pressurized to 4 bar (about 58 psi) with a 22 mm nozzle, following the physics in NASA’s <a href="https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/flight-of-a-water-rocket/">Beginner’s Guide to Aeronautics</a>. While water remains, the trapped air expands adiabatically and pushes the water out at a speed given by Bernoulli’s equation. After leaving a 0.6 m launch rail, the rocket flies under gravity and quadratic air drag. The longest flight is about 60 m, at roughly 39% water and 38°. NASA’s guide gives about 40% as a typical fill.</p>
<p>The Gaussian process fits standardized distances with a constant mean and a Matérn 5/2 kernel. Each input has its own length scale, chosen by maximizing the marginal likelihood. Expected improvement, EI(x) = E[max{f(x) − f<sub>best</sub>, 0}], is evaluated on a 50 × 50 grid, and its largest value sets the next launch. The page starts with three launches away from the best setting.</p>
<p>The model leaves out the burst of air after the water runs out, wind and the rocket’s rotation. It is for illustration only.</p>
</details>
</section>
<section>
<h2>Computer model calibration</h2>
<p>Even when we can predict a simulator’s output accurately, the simulator itself may disagree with what we observe in the lab. Calibration uses physical measurements to estimate unknown parameters in the simulator. The challenge is that some of the disagreement may persist for every choice of parameter.</p>
<h3>Active learning for computer model calibration</h3>
<p>If you could afford just one more observation, would you run the simulator again or take another measurement in the lab? I study how to make that choice when we care about both estimating model parameters and predicting the physical process.</p>
<figure hidden id="abplot">
<h3>Try calibrating a simple simulator</h3>
<p>Move the slider to change the slope of the dashed line. How close can you get to the physical response?</p>
<div class="controls"><b style="color:#006d99">━ Physical response</b><b style="color:#ac471f">┄ Simulator θx</b></div>
<svg viewBox="0 0 540 244" role="img" aria-label="The curved physical response rises and flattens. The straight simulator line changes slope with theta.">
<path d="M36 16H522 M36 96H522 M36 176H522 M36 16V216H522" fill="none" stroke="#bed3df"/>
<g font-family="system-ui" font-size="15" fill="#385569"><text x="13" y="21">5</text><text x="13" y="101">3</text><text x="13" y="181">1</text><text x="32" y="236">0</text><text x="272" y="236">x</text><text x="515" y="236">1</text></g>
<path id="abgap" fill="#a4dcf4" opacity=".55"/>
<path id="abtruth" fill="none" stroke="#00a0d1" stroke-width="4"/>
<line id="abline" x1="36" y1="216" x2="522" stroke="#ac471f" stroke-width="4" stroke-dasharray="10 6"/>
</svg>
<div class="controls"><label for="abtheta">Slope θ = <output id="abval"></output></label><span>Root mean square error <output id="aberr"></output></span></div>
<input type="range" id="abtheta" min="2" max="5" step=".001" value="4.4">
<div class="controls"><button type="button" id="abbest">Show best fit</button><button type="button" id="abreset">Reset</button></div>
</figure>
<p>Try the best fit. The line still falls below the curve in some places and above it in others. That remaining gap illustrates what statisticians call <em>model discrepancy</em>.</p>
<details><summary>The mathematics behind the example</summary>
<p>In this illustration, φ(x) = 4x + x sin(5x) and f(x, θ) = θx on [0, 1]. The L² target minimizes the integrated squared gap. Differentiating gives θ* = ∫ xφ(x) dx / ∫ x² dx ≈ 3.565. The residual is orthogonal to the simulator derivative x.</p>
<p>The demo uses midpoint quadrature over 1,000 intervals. It illustrates the calibration target with a known response. In practice, we observe noisy measurements at a limited number of locations.</p></details>
</section>
<section><h2>Statistical inference and machine learning</h2>
<p>What can we learn from patterns in high-dimensional data? I’ve explored this question in two settings, from detecting events in climate simulations to studying connections between brain regions.</p>
<div class="work"><div><small>Sandia National Laboratories</small><h3>Finding events in climate simulations</h3><p>Saving every simulation snapshot can be costly. I used manifold learning to detect changes as simulations ran and identify which snapshots to keep.</p><a href="/publications/">See publications ↗</a></div>
<div><small>IMSI</small><h3>Studying brain connectivity</h3><p>I built a Python pipeline for comparing functional connectivity in fMRI data from people with schizophrenia and controls. I’m now studying how logistic lasso identifies connections associated with group differences.</p></div></div></section>
<section><small>Methods</small><h2>Questions I work on</h2>
<details><summary>Bayesian inverse problems</summary><p>Which parameter values are consistent with the observations? I study how model discrepancy affects what we can identify and when calibration recovers a meaningful parameter.</p></details>
<details><summary>Uncertainty quantification</summary><p>How much uncertainty comes from limited simulator runs? I study how uncertainty in a surrogate model carries through to predictions and which inputs contribute most to the variation we see.</p></details>
<details><summary>Active learning and Bayesian optimization</summary><p>Where should we sample next? For prediction, I study how a candidate observation could reduce variance across the input space. For optimization, I’m interested in balancing exploration with improvement over the best result so far.</p></details>
<details><summary>Monte Carlo inference</summary><p>How can we account for uncertainty in a simulator we cannot afford to evaluate repeatedly? I use draws from a Gaussian process emulator to carry that uncertainty through calibration and prediction.</p></details>
</section>
<section><h2>Let’s talk research</h2><p>I expect to complete my PhD in Statistics at Michigan State University in May 2027. I’m looking for postdoctoral and faculty opportunities in statistics, uncertainty quantification and scientific machine learning.</p><a href="mailto:boahenan@msu.edu">boahenan@msu.edu ↗</a></section>
</div>
<script>
(()=>{
const el=id=>document.getElementById('ab'+id);
const points=Array.from({length:1000},(_,i)=>(i+.5)/1000);
const truth=x=>x*(4+Math.sin(5*x));
const sum=f=>points.reduce((s,x)=>s+f(x),0);
const best=sum(x=>x*truth(x))/sum(x=>x*x);
const curve=Array.from({length:201},(_,i)=>[36+486*i/200,216-40*truth(i/200)]).join(' L');
el('truth').setAttribute('d','M'+curve);
function draw(){
 const t=Number(el('theta').value);
 el('line').setAttribute('y2',216-40*t);
 el('gap').setAttribute('d','M'+curve+' L522,'+(216-40*t)+' Z');
 el('val').textContent=t.toFixed(3);
 el('err').textContent=Math.sqrt(sum(x=>(truth(x)-x*t)**2)/points.length).toFixed(3);
}
el('theta').oninput=draw;
el('best').onclick=()=>{el('theta').value=best.toFixed(3);draw()};
el('reset').onclick=()=>{el('theta').value=4.4;draw()};
draw();
el('plot').hidden=false;
})();
</script>
<script src="{{ '/assets/js/research/rd-core.js' | relative_url }}"></script>
<script src="{{ '/assets/js/research/rocket-model.js' | relative_url }}"></script>
<script src="{{ '/assets/js/research/rocket-demo.js' | relative_url }}"></script>
