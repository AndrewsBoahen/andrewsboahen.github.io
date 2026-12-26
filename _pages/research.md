<!--
  research-sections.md
  ─────────────────────────────────────────────────────────────────────────
  Paste everything below this comment into _pages/research.md, directly
  AFTER your existing "Research Overview" section (keep that section as is).

  Conventions assumed (adjust to match the rest of your site if they differ):
    • Math: kramdown + MathJax. $$…$$ inside a paragraph renders inline;
      $$…$$ on its own lines (blank lines around it) renders as display math.
    • Mermaid: rendered from <div class="mermaid"> blocks.
    • Collapsible panels use <details markdown="1"> so kramdown still parses
      the Markdown and math inside them.
  Items marked TODO need a link or path that only you know.
-->

<div class="mermaid">
flowchart LR
  GP["Gaussian & deep<br/>Gaussian processes"] --> SUR["Surrogate<br/>modeling"]
  DES["Sequential &<br/>optimal design"] --> SUR
  SUR --> CAL["Calibration &<br/>discrepancy"]
  SUR --> UQ["Uncertainty<br/>quantification"]
  SUR --> BO["Bayesian<br/>optimization"]
  CAL --> UQ
  DES -.-> BO
  click GP "#gaussian-processes"
  click SUR "#surrogate-modeling"
  click DES "#sequential-design"
  click CAL "#calibration"
  click UQ "#uncertainty-quantification"
  click BO "#bayesian-optimization"
</div>

<p style="text-align:center; font-size:0.8em; color:#6b7178; margin-top:-0.5em;">How the research themes fit together. Click a node to jump to that section.</p>

---

## Computer model calibration and discrepancy modeling {#calibration}

Computer models encode scientific understanding of a physical system, but they depend on parameters $$\theta$$ that cannot be measured directly and they are, inevitably, imperfect representations of reality. *Calibration* combines a limited number of physical observations with simulator output to learn $$\theta$$, while *discrepancy modeling* accounts for the systematic gap that remains even at the best parameter value. In the framework of Kennedy and O'Hagan, a field observation at input $$x$$ is written

$$
y(x) \;=\; \eta(x, \theta) \;+\; \delta(x) \;+\; \varepsilon, \qquad \varepsilon \sim \mathcal{N}(0, \sigma^2),
$$

where $$\eta$$ is the simulator and $$\delta$$ is a discrepancy function, typically given a Gaussian-process prior. A central difficulty is that $$\theta$$ and $$\delta$$ are confounded: many combinations of the two explain the data equally well. My dissertation develops **non-additive calibration (NAC)**, which extends this formulation beyond additive discrepancy and uses orthogonality conditions on the discrepancy prior to restore identifiability, together with theory on the existence, uniqueness, and convergence of the resulting estimators.
<!-- TODO: check that the NAC sentence above matches how you describe the framework in your papers. -->

{% include research/calibration-demo.html %}

The demonstration shows the two characteristic failure modes. Ignoring discrepancy yields a confident posterior concentrated at the *wrong* parameter value, since $$\theta$$ is forced to absorb the model error. Including a discrepancy term moves the posterior back toward the data-generating value but widens it, which is a direct visual consequence of the confounding between $$\theta$$ and $$\delta$$.

<details class="rd-details" markdown="1">
<summary>Technical details</summary>

Under a GP prior $$\delta \sim \mathcal{GP}(0, k_\delta)$$ and a flat prior on $$\theta$$, the marginal posterior is

$$
\pi(\theta \mid \mathbf{y}) \;\propto\; \mathcal{N}\!\big(\mathbf{y} - \boldsymbol{\eta}(\theta) \,;\, \mathbf{0},\; K_\delta + \sigma^2 I\big),
$$

which the demonstration evaluates on a grid. Frequentist alternatives define the target parameter as a projection, for example the $$L_2$$-calibration parameter $$\theta^\star = \arg\min_\theta \lVert \zeta(\cdot) - \eta(\cdot, \theta) \rVert_{L_2}$$, where $$\zeta$$ is the true process (Tuo & Wu, 2015). Orthogonal GP priors impose the corresponding orthogonality between $$\delta$$ and the gradient of $$\eta$$ with respect to $$\theta$$ (Plumlee, 2017).

**Key references.** Kennedy & O'Hagan (2001, *JRSS-B*); Tuo & Wu (2015, *Annals of Statistics*); Plumlee (2017, *JASA*).
</details>

<div class="rd-related">
  <a href="https://github.com/AndrewsBoahen/NLCalib">NLCalib (R package)</a><!-- TODO: confirm repository URL -->
  <span>Topics: KOH calibration · identifiability · L<sub>2</sub> calibration · orthogonal GPs</span>
</div>

---

## Surrogate modeling {#surrogate-modeling}

High-fidelity simulators, such as finite-element solvers, PDE models, and agent-based systems, may require hours or days per run, which makes direct use in calibration, optimization, or uncertainty propagation infeasible. A *surrogate* (or *emulator*) is a statistical approximation $$\hat{\eta}$$ trained on a modest set of simulator runs $$\{(x_i, \eta(x_i))\}_{i=1}^N$$ that predicts the simulator output at new inputs at negligible cost, *together with a measure of its own uncertainty*. That uncertainty is what distinguishes statistical emulation from generic function approximation: it propagates honestly into every downstream inference and indicates where additional runs would be most informative.

| Surrogate class | Uncertainty quantification | Data regime | Strengths |
|---|---|---|---|
| Gaussian processes | Exact, closed form | Small to moderate $$N$$ | Interpolation, calibrated error bars |
| Deep Gaussian processes | Approximate (variational / MCMC) | Moderate $$N$$ | Non-stationary responses |
| Polynomial chaos expansions | Via the expansion coefficients | Smooth, low-dimensional inputs | Analytical Sobol' indices |
| Neural-network surrogates | Requires ensembles or Bayesian layers | Large $$N$$ | High-dimensional inputs and outputs |

My work focuses on Gaussian-process and deep Gaussian-process surrogates, which offer the most principled uncertainty quantification in the small-data regime typical of expensive computer experiments.

<div class="rd-related">
  <span>Topics: emulation · multi-fidelity · non-stationarity · scalable GPs</span>
</div>

---

## Gaussian and deep Gaussian processes {#gaussian-processes}

A Gaussian process (GP) is a prior over functions, $$f \sim \mathcal{GP}(m, k)$$, fully specified by a mean function and a covariance kernel that encodes assumptions about smoothness and length scale. Conditioning on noisy observations $$\mathbf{y}$$ at inputs $$X$$ yields a closed-form posterior at a new input $$x_\ast$$:

$$
\mu(x_\ast) = \mathbf{k}_\ast^\top (K + \sigma_n^2 I)^{-1} \mathbf{y}, \qquad
s^2(x_\ast) = k(x_\ast, x_\ast) - \mathbf{k}_\ast^\top (K + \sigma_n^2 I)^{-1} \mathbf{k}_\ast .
$$

The kernel hyperparameters are typically estimated by maximizing the log marginal likelihood, which balances data fit against model complexity automatically. The playground below lets you observe each of these components directly.

{% include research/gp-playground.html %}

A stationary kernel assumes the same smoothness everywhere in the input space, which is often violated by physical simulators that exhibit regime changes, shocks, or boundary layers. **Deep Gaussian processes** address this by composition, $$f = g_L \circ \cdots \circ g_1$$ with each layer $$g_\ell \sim \mathcal{GP}$$, so that the inner layers act as a learned, input-dependent warping of the space.

{% include research/dgp-samples.html %}

<details class="rd-details" markdown="1">
<summary>Technical details</summary>

The log marginal likelihood is

$$
\log p(\mathbf{y} \mid X, \boldsymbol{\psi}) = -\tfrac{1}{2}\, \mathbf{y}^\top K_y^{-1} \mathbf{y} \;-\; \tfrac{1}{2} \log \lvert K_y \rvert \;-\; \tfrac{n}{2} \log 2\pi, \qquad K_y = K + \sigma_n^2 I,
$$

where the first term rewards fit and the log-determinant penalizes complexity. Exact inference costs $$\mathcal{O}(n^3)$$, which motivates sparse, inducing-point, and Vecchia approximations for larger designs. For deep GPs the marginal likelihood is intractable, and inference proceeds by doubly stochastic variational inference or by elliptical slice sampling of the latent layers.

**Key references.** Rasmussen & Williams (2006); Damianou & Lawrence (2013, *AISTATS*); Sauer, Gramacy & Higdon (2023, *Technometrics*).
</details>

<div class="rd-related">
  <a href="https://github.com/AndrewsBoahen/GPReg">GPReg (package)</a>
  <span>Topics: kernels · marginal likelihood · deep GPs · scalable inference</span>
</div>

---

## Uncertainty quantification {#uncertainty-quantification}

Uncertainty quantification (UQ) asks how confident we can be in a model-based prediction once every source of uncertainty is acknowledged: uncertain inputs, unknown parameters, model inadequacy, numerical error, and finite data. My work addresses three complementary questions.

- **Forward propagation.** Given a distribution on the inputs $$X \sim p(x)$$, what is the induced distribution of the output $$\eta(X)$$? Surrogates make the required Monte Carlo integration affordable, and the emulator's own uncertainty can be propagated alongside the input uncertainty.
- **Sensitivity analysis.** Which inputs drive the output variability? The first-order Sobol' index $$S_i = \operatorname{Var}\!\big(\mathbb{E}[\eta(X) \mid X_i]\big) / \operatorname{Var}\big(\eta(X)\big)$$ apportions the output variance among the inputs and identifies the parameters that matter most.
- **Inverse problems.** Given observations, what can be learned about the inputs and parameters? This is precisely the [calibration](#calibration) problem, posed in a Bayesian framework with the posterior $$\pi(\theta \mid y) \propto L(y \mid \theta)\, \pi_0(\theta)$$.

When distributional assumptions are untrustworthy, **conformal prediction** provides finite-sample, distribution-free coverage guarantees: for exchangeable data, a split-conformal interval $$\hat{C}(x)$$ satisfies $$\Pr\{Y \in \hat{C}(X)\} \ge 1 - \alpha$$ regardless of the underlying model.

<details class="rd-details" markdown="1">
<summary>Technical details</summary>

Total-effect indices $$S_{T_i} = \mathbb{E}\big[\operatorname{Var}(\eta(X) \mid X_{\sim i})\big] / \operatorname{Var}(\eta(X))$$ additionally capture interactions; the gap $$S_{T_i} - S_i$$ measures how strongly input $$i$$ interacts with the others. For a GP surrogate, both indices admit closed-form or semi-analytical expressions under product kernels and independent inputs, along with credible intervals that reflect emulator uncertainty.

**Key references.** Sobol' (2001, *Math. Comput. Simul.*); Saltelli et al. (2008); Oakley & O'Hagan (2004, *JRSS-B*); Lei et al. (2018, *JASA*).
</details>

<div class="rd-related">
  <a href="https://github.com/AndrewsBoahen/Conformal-Prediction-Streamlit-App-Project">Conformal prediction app</a>
  <span>Topics: propagation · Sobol' indices · inverse problems · conformal prediction</span>
</div>

---

## Sequential and optimal design {#sequential-design}

When each simulator run or physical experiment is expensive, *where* to collect data matters as much as *how* to model it. Space-filling designs, such as Latin hypercube and maximin distance designs, provide a robust initial exploration of the input space. Model-based sequential designs then use the current surrogate to select each new run where it is expected to be most informative. From a decision-theoretic standpoint, an optimal design maximizes the expected information gain about the quantity of interest,

$$
\mathrm{EIG}(x) = \mathbb{E}_{y \mid x}\Big[ \mathrm{KL}\big( p(\theta \mid y, x) \,\Vert\, p(\theta) \big) \Big],
$$

while for GP surrogates two classical and computationally convenient criteria are **ALM** (Active Learning MacKay), which selects the input of maximal predictive variance, and **ALC** (Active Learning Cohn), which selects the input that most reduces the predictive variance *integrated* over the input space. In my research these strategies are coupled with calibration, so that new simulator runs are directed toward the region of the parameter space that matters for the calibrated prediction.

![ALM vs ALC sequential acquisitions](/images/ALM_vs_ALC.gif)
<!-- TODO: replace the path above with the location of your existing ALM/ALC GIF. -->

<details class="rd-details" markdown="1">
<summary>Technical details</summary>

For a GP with posterior variance $$s_n^2(\cdot)$$ after $$n$$ runs, ALM selects $$x_{n+1} = \arg\max_x s_n^2(x)$$, whereas ALC selects

$$
x_{n+1} = \arg\max_{\tilde{x}} \int \Big[ s_n^2(x) - s_{n+1}^2(x \mid \tilde{x}) \Big]\, dx ,
$$

where $$s_{n+1}^2(\,\cdot \mid \tilde{x})$$ is the variance after hypothetically adding $$\tilde{x}$$. Because GP predictive variances do not depend on the unobserved response, ALC is available in closed form. ALM tends to favor the boundaries of the domain, while ALC places points with a more global view of the prediction error.

**Key references.** MacKay (1992, *Neural Computation*); Cohn (1996, *Neural Networks*); Gramacy (2020), *Surrogates*.
</details>

<div class="rd-related">
  <span>Topics: space-filling designs · ALM / ALC · expected information gain · batch design</span>
</div>

---

## Bayesian optimization {#bayesian-optimization}

Many scientific and engineering problems require optimizing an objective that is expensive to evaluate, noisy, and available only as a black box, so gradients are unavailable and every evaluation counts. Bayesian optimization (BO) addresses this by placing a GP surrogate on the objective and choosing each new evaluation by maximizing an *acquisition function* that trades off exploration of uncertain regions against exploitation of promising ones. For minimization, the widely used expected improvement criterion is

$$
\mathrm{EI}(x) = \mathbb{E}\big[\max\{f_{\min} - f(x),\, 0\}\big]
= \big(f_{\min} - \mu(x)\big)\,\Phi(z) + s(x)\,\phi(z), \qquad z = \frac{f_{\min} - \mu(x)}{s(x)} .
$$

{% include research/bo-demo.html %}

Step through the demonstration with each acquisition function. Expected improvement balances the two objectives automatically, the lower confidence bound makes the trade-off explicit through the multiplier on $$s(x)$$, and Thompson sampling randomizes it by optimizing a single draw from the posterior. With expected improvement or the lower confidence bound, the search escapes the local minimum near $$x \approx 0.14$$ and locates the global minimum near $$x \approx 0.76$$ within about eight evaluations. Thompson sampling is randomized, so its path differs from run to run and occasionally needs a few more steps.

### Example: launching a water rocket {#water-rocket}

The demonstration below brings surrogate modeling and Bayesian optimization together on a simple physical system. A pressurized bottle rocket has two design inputs: the fraction of the bottle filled with water and the launch angle. The response is the distance flown. The trade-off in the water fraction is physical. Too little water gives little reaction mass to expel, whereas too much leaves too little compressed air to expel it. Each launch is treated as an expensive experiment. A Gaussian-process surrogate turns the launches made so far into a prediction, with uncertainty, over the entire input space, and Bayesian optimization uses that prediction to decide where to launch next.

{% include research/rocket-demo.html %}

<details class="rd-details" markdown="1">
<summary>Technical details</summary>

**Optimization under uncertainty.** When the objective depends on uncontrollable or random inputs $$\xi$$, the target becomes a risk measure such as $$\min_x \mathbb{E}_\xi\big[f(x, \xi)\big]$$ or a quantile of $$f(x, \xi)$$, and the surrogate must be built over the joint space $$(x, \xi)$$. **Batch BO** selects $$q > 1$$ points per iteration, using criteria such as $$q$$-EI or Thompson sampling with independent draws, to exploit parallel computing resources.

**Key references.** Jones, Schonlau & Welch (1998, *J. Global Optimization*); Srinivas et al. (2010, *ICML*); Frazier (2018), *A Tutorial on Bayesian Optimization*.
</details>

<div class="rd-related">
  <span>Topics: acquisition functions · Thompson sampling · batch BO · optimization under uncertainty</span>
</div>

---

> **Connecting the threads.** These areas form a single pipeline for scientific inference with expensive models: Gaussian processes supply the probabilistic machinery, surrogate modeling makes expensive simulators tractable, sequential design decides where to spend the computational budget, calibration links the simulator to reality, and uncertainty quantification and Bayesian optimization turn the result into reliable predictions and decisions for computer experiments, engineering sciences, and mission-critical physical systems.

{% include research/demos-assets.html %}
