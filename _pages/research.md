---
title: "Research Overview"
permalink: /research/
author_profile: true
---
<link rel="stylesheet" href="{{ '/assets/css/research.css' | relative_url }}">
<div id="abr">
<p> My research spans the topics of $\color{#00a0d1}{\text{computer model calibration,}}$ $\color{#00a0d1}{\text{surrogate modeling, }}$ $\color{#00a0d1}{\text{Gaussian and deep Gaussian processes, }}$ $\color{#00a0d1}{\text{uncertainty quantification, }}$ sequential and optimal design, and Bayesian optimization, with applications in computer experiments, engineering sciences, and mission-critical physical systems.</p>
 
<p> I specifically develop statistical methods for learning from computer simulations and experimental data. Two questions guide much of my work. How much confidence can we place in a model’s predictions? And when collecting data is expensive, where, and what type of data, should we acquire next?</p>
 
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
<p>In this illustration, $\varphi(x) = 4x + x sin(5x)$ and $f(x, \theta) = \theta x$ on $\Omega=[0, 1].$ The $L_2$ calibration parameter $\theta_{L_2}$ minimizes $$\| \varphi(x) - f(x, \theta)\|_{L_2}.$$ Differentiating gives $$\theta^* = \int_{\Omega} x\varphi(x) dx / \int_{\Omega} x² dx \approx 3.565.$$ The residual is orthogonal to the simulator's gradient x. The demo illustrates the calibration target with a known response. In practice, we observe noisy measurements at a limited number of locations.</p></details>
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
