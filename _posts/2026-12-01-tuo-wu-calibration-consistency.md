---
title: "What Should Computer Model Calibration Estimate? A Tour of Tuo and Wu's Consistency Theory"
date: 2026-12-01
permalink: /posts/2026/12/tuo-wu-calibration-consistency/
excerpt: "When a simulator is imperfect, the 'true' calibration parameter does not exist. A chronological tour of how Rui Tuo and C. F. Jeff Wu redefined the target of calibration, showed where the Kennedy–O'Hagan method actually converges, and built efficient estimators."
tags:
  - computer experiments
  - calibration
  - Gaussian processes
  - uncertainty quantification
---

Suppose you drop a ball from a tower and want to learn the acceleration due to gravity, $$g$$. You have a computer model of the fall that includes gravity but ignores air resistance, and you have a handful of measured drop times. Fitting $$g$$ so that the model matches the measurements feels natural. Yet the fitted value will be biased: the model can only explain the extra drag-induced delay by pretending gravity is weaker. No amount of data fixes this. As Sauer and Gramacy put it in their [discussion of Marmin and Filippone (2022)](https://doi.org/10.1214/21-BA1293), you cannot identify $$g$$ "not with any amount of data."

This is the central puzzle of **computer model calibration**, and it raises a sharp question: *if the model is wrong, what is the calibrated parameter actually estimating?* Between 2014 and 2019, Rui Tuo and C. F. Jeff Wu gave the first rigorous answers. This post walks through their results in the order they were developed, with the main ideas behind each proof and the intuition for why the results come out the way they do. Readers new to the area can skim the boxed definitions and the intuition paragraphs; specialists can focus on the proof sketches.

## The setup in one paragraph

A **computer model** (or simulator) $$y^s(x,\theta)$$ takes control inputs $$x \in \Omega$$, such as a drop height, and **calibration parameters** $$\theta \in \Theta$$, such as $$g$$, that cannot be set or measured in the physical experiment. A **physical experiment** gives observations

$$
y^p_i = \zeta(x_i) + e_i, \qquad i = 1,\dots,n,
$$

where $$\zeta$$ is the true physical process and $$e_i$$ is measurement noise. The influential framework of [Kennedy and O'Hagan (2001)](https://doi.org/10.1111/1467-9868.00294), "KOH" below, writes

$$
\zeta(x) = y^s(x,\theta) + \delta(x),
$$

with a **discrepancy function** $$\delta$$ that captures what the simulator gets wrong, and places Gaussian process (GP) priors on $$\delta$$ (and on $$y^s$$ when the simulator is expensive).

## The identifiability problem

Here is the catch. For *every* value of $$\theta$$, the function $$\delta_\theta(x) = \zeta(x) - y^s(x,\theta)$$ is a perfectly valid discrepancy. The data cannot tell the pairs $$(\theta, \delta_\theta)$$ apart, because they all reproduce the same $$\zeta$$. So when the model is imperfect, there is no "true" $$\theta$$ to be consistent for. Before one can prove that an estimator converges, one has to decide *what it should converge to*. That is where Tuo and Wu begin.

**A road map of the four papers.** They are listed in the order they were developed; the first circulated as a preprint in 2014 and appeared in print after the second.

| Order | Paper | Data | Main question |
| --- | --- | --- | --- |
| 1 | Tuo & Wu, *SIAM/ASA JUQ* (2016) | No noise | What should calibration estimate, and where does KOH converge? |
| 2 | Tuo & Wu, *Annals of Statistics* (2015) | Noisy | Can the target be estimated at the parametric rate, efficiently? |
| 3 | Tuo & Wu, *Statistica Sinica* (2018) | Both | Does KOH at least *predict* well? |
| 4 | Tuo, *SIAM/ASA JUQ* (2019) | Noisy | Can efficient calibration be done in one step, KOH-style? |

```mermaid
flowchart LR
  A["1. Define the target:<br/>L2 projection θ*<br/>KOH → θ′ ≠ θ*"] --> B["2. Noisy data:<br/>√n, efficient<br/>L2 calibration"]
  A --> C["3. KOH prediction<br/>is consistent<br/>even if θ is not"]
  B --> D["4. Projected kernel:<br/>one-step, efficient,<br/>Bayesian reading"]
```

Two technical notions recur throughout, so here they are in plain words.

- **Fill distance** $$h(D_n)$$: the radius of the largest "hole" in the design $$D_n$$, that is, the farthest any point of $$\Omega$$ is from its nearest design point. Designs that fill the space have $$h(D_n) \to 0$$.
- **Native space (RKHS) norm** $$\lVert f \rVert_{\mathcal N_\Phi}$$: every GP correlation function $$\Phi$$ comes with a norm that measures how "rough" a function is *from that kernel's point of view*. Smooth functions the kernel likes have small norm; wiggly ones have large norm. Kernel interpolation (kriging without noise) produces the interpolant of smallest native norm.

---

## 1. Defining the target, and where KOH really goes (2014 preprint; *SIAM/ASA JUQ*, 2016)

[Tuo and Wu (2016)](https://doi.org/10.1137/151005841) ([arXiv](https://arxiv.org/abs/1508.07155)) study the cleanest case: the physical system is observed *without noise*. Write $$\epsilon(x,\theta) = y^p(x) - y^s(x,\theta)$$ for the residual.

### The target: the $$L_2$$ projection

Since a true $$\theta$$ does not exist, they *define* the target as the parameter that makes the simulator the best approximation to reality:

$$
\theta^* = \arg\min_{\theta\in\Theta} \lVert \epsilon(\cdot,\theta) \rVert_{L_2(\Omega)} .
$$

An estimator is called **$$L_2$$-consistent** if it converges to $$\theta^*$$ as the design fills $$\Omega$$.

*Intuition.* If you will use the calibrated simulator to predict at inputs spread uniformly over $$\Omega$$, then $$\theta^*$$ minimizes the expected squared prediction error. It is well defined even when the model is wrong, and it coincides with the "true" value whenever the model happens to be right.

### Result A: KOH converges, but to the wrong place

The paper analyzes a simplified, frequentist KOH: the discrepancy is a GP with a known correlation $$\Phi$$, and $$\theta$$ and the variance are estimated by maximum likelihood. Profiling out the variance turns the likelihood into a norm:

$$
\hat\theta_{KO} = \arg\min_{\theta}\; \epsilon(\mathbf x,\theta)^\top \Phi^{-1} \epsilon(\mathbf x,\theta)
= \arg\min_{\theta}\; \lVert \hat\epsilon(\cdot,\theta) \rVert^2_{\mathcal N_\Phi},
$$

where $$\hat\epsilon$$ interpolates the residuals. The main theorem then says that, as the design fills the space,

$$
\hat\theta_{KO} \;\longrightarrow\; \theta' = \arg\min_\theta \lVert \epsilon(\cdot,\theta) \rVert_{\mathcal N_\Phi},
$$

which in general is **not** $$\theta^*$$. KOH is therefore not $$L_2$$-consistent.

**Proof idea.** Three steps.

1. *A Pythagorean identity.* Because the interpolant has the smallest native norm among all interpolants, $$\lVert\hat\epsilon\rVert^2 + \lVert\epsilon - \hat\epsilon\rVert^2 = \lVert\epsilon\rVert^2$$ in the native norm.
2. *Uniform convergence.* The gap between the empirical criterion and its limit is exactly the native norm of the interpolation error. Classical scattered-data bounds ([Wendland, 2005](https://doi.org/10.1017/CBO9780511617539)) make this small uniformly in $$\theta$$ as $$h(D_n) \to 0$$.
3. *Argmin continuity.* If a criterion converges uniformly to a limit with a unique minimizer, the minimizers converge too. This is the same logic as the consistency proof for M-estimators.

**Intuition: why the native norm is the wrong yardstick.** In the frequency domain, the native norm weights each frequency of a function by the reciprocal of the kernel's spectrum. Smooth kernels have spectra that decay fast, so high-frequency components are penalized enormously. KOH therefore prefers a $$\theta$$ that leaves a *smooth* discrepancy, even if that discrepancy is much larger on average. Which $$\theta$$ wins depends on the kernel you happened to choose. The calibrated value becomes a byproduct of a modeling convenience.

### Result B: a fix by shrinking the correlation length

Suppose the correlation belongs to a scale family, $$R(x;\phi) = R(\phi x;1)$$, so a large $$\phi$$ means a short correlation length $$1/\phi$$. The paper shows that KOH with kernel $$R(\cdot;\phi_n)$$ *is* $$L_2$$-consistent, provided

$$
\phi_n \to \infty \quad\text{and}\quad \phi_n\, h(D_n) \to 0 .
$$

**Proof idea.** Multiplying the criterion by a positive constant does not change the minimizer, so it is enough to show that a suitably normalized native norm converges to the $$L_2$$ norm, uniformly in $$\theta$$. The error splits into two pieces.

- *The norm piece.* The normalized integral operator with kernel $$R(\cdot;\phi)$$ is a mollifier: it averages a function over a window of width $$1/\phi$$, so it tends to the identity. Writing the residual as the operator applied to some $$u_\theta$$, the normalized native norm equals $$\langle u_\theta, \epsilon\rangle_{L_2}$$. Self-adjointness and Cauchy–Schwarz then bound its distance from $$\lVert\epsilon\rVert^2_{L_2}$$ by $$\lVert u_\theta\rVert \cdot \lVert \epsilon - \kappa_\phi\epsilon\rVert$$, and the second factor is of order $$1/\phi$$ when $$\epsilon$$ has bounded gradient.
- *The interpolation piece.* Rescaling inputs by $$\phi$$ turns $$R(\cdot;\phi)$$ into the fixed kernel $$R(\cdot;1)$$, but it also stretches the design: the fill distance becomes $$\phi h$$. Interpolation stays accurate only if $$\phi_n h(D_n) \to 0$$, which means the design must resolve the shrinking correlation length.

**Intuition.** In frequency terms, the normalized spectral weight becomes $$\tilde R(0)/\tilde R(\omega/\phi)$$, which tends to 1 at every fixed frequency. The kernel stops singling out high frequencies, and by Plancherel's theorem a flat frequency weighting *is* the $$L_2$$ norm. The two conditions pull against each other: $$\phi_n$$ must grow, but more slowly than $$1/h(D_n)$$. There is also a price. A very short correlation length makes the discrepancy look like noise between design points, which sacrifices the smooth discrepancy that makes KOH predict well. Finally, the theorem concerns a prescribed sequence $$\phi_n$$; maximum likelihood estimation of $$\phi$$ in standard KOH is not guaranteed to behave this way.

### Result C: $$L_2$$ calibration, with rates

The direct approach is to interpolate the field data first and then project:

$$
\hat\theta_{L_2} = \arg\min_{\theta} \lVert \hat y^p - y^s(\cdot,\theta) \rVert_{L_2(\Omega)} .
$$

If the kernel has $$2k$$ continuous derivatives, the error is $$O(h^k)$$ in the fill distance, improving to $$O(h^{2k})$$ under an extra smoothness condition. When the simulator itself must be emulated from runs on a design $$G_n$$, the error is the larger of the field-data and simulator-data interpolation errors. Ordinary least squares is also $$L_2$$-consistent under uniform random or quasi-Monte Carlo designs, but slower.

**Proof idea: perturbing a minimizer.** Bound the interpolation error in the sup norm, which controls how far the gradient of the empirical criterion is from the gradient of the limit. A Taylor expansion of the gradient at $$\theta^*$$, with an invertible Hessian $$H$$, then gives

$$
\hat\theta - \theta^* \approx -H^{-1}\, \nabla_\theta(\text{criterion error}),
$$

so the parameter inherits the convergence rate of the function estimate.

---

## 2. Noisy data: the parametric rate and efficiency (*Annals of Statistics*, 2015)

[Tuo and Wu (2015)](https://doi.org/10.1214/15-AOS1314) ([arXiv](https://arxiv.org/abs/1507.07280)) move to the realistic case of noisy observations, $$y^p_i = \zeta(x_i) + e_i$$, with the target $$\theta^* = \arg\min_\theta \lVert \zeta - y^s(\cdot,\theta)\rVert_{L_2(\Omega)}$$. The noise is excluded from the target, so it remains well defined.

**The two-step estimator.**

1. Estimate $$\zeta$$ by kernel ridge regression, which is the same as the GP posterior mean with a nugget term, with penalty $$\lambda_n$$.
2. Project: $$\hat\theta_{L_2} = \arg\min_\theta \lVert \hat\zeta - \hat y^s(\cdot,\theta)\rVert_{L_2(\Omega)}$$, where $$\hat y^s$$ is an accurate emulator.

The key assumptions are a uniform random design, a unique interior $$\theta^*$$, $$\zeta$$ in the RKHS of the kernel, a small penalty ($$\lambda_n = o(n^{-1/2})$$), and an emulator error that is negligible compared with the physical noise. The last is realistic when simulator runs vastly outnumber physical runs.

### The main results

Let $$V$$ be the Hessian of the $$L_2$$ loss at $$\theta^*$$ and $$W = E[\partial_\theta y^s\, \partial_\theta y^{s\top}]$$, evaluated at $$\theta^*$$. Then:

- **Asymptotic normality (Theorem 1).**

  $$
  \sqrt n\,(\hat\theta_{L_2} - \theta^*) \xrightarrow{d} N\!\big(0,\; 4\sigma^2 V^{-1} W V^{-1}\big).
  $$

- **Efficiency (Theorem 2).** With normal errors, no regular estimator of $$\theta^*$$ can do better: $$L_2$$ calibration attains the semiparametric efficiency bound.
- **Least squares (Theorem 3).** Ordinary least squares is consistent too, but its asymptotic variance carries an extra term driven by the size of the discrepancy. The two variances coincide only when the model is perfect.

### Proof idea

The estimator is treated as a Z-estimator with an infinite-dimensional nuisance, $$\zeta$$.

1. **Consistency.** The empirical $$L_2$$ criterion converges uniformly in $$\theta$$ because $$\hat\zeta \to \zeta$$.
2. **Two first-order conditions.** One comes from minimizing over $$\theta$$; the other from the kernel ridge regression itself, perturbed in the sensitivity direction $$\partial y^s/\partial\theta_j$$. Together they tie the key quantity $$\int (\hat\zeta - \zeta)\, \partial_\theta y^s$$ to the noise average $$\tfrac1n\sum_i e_i\, \partial_\theta y^s(x_i)$$.
3. **Empirical process theory.** Donsker-class arguments, using entropy bounds for RKHS balls, show the remaining cross terms are negligible.
4. **Taylor expansion and the CLT.** Expanding around $$\theta^*$$ gives a linear representation of $$\hat\theta - \theta^*$$ as an average of independent terms, and the central limit theorem finishes the job.

### Intuitions

- **Why $$\sqrt n$$ when $$\hat\zeta$$ is slow.** The function estimate $$\hat\zeta$$ converges at a nonparametric rate, slower than $$n^{-1/2}$$. But $$\hat\theta$$ depends on $$\hat\zeta$$ only through a few smooth averages, $$\int \hat\zeta\, \partial_\theta y^s$$. Smooth averages of a nonparametric estimate can be estimated at the parametric rate, just as the mean of a distribution can be estimated well even when its density cannot. The small penalty $$\lambda_n$$ slightly undersmooths, which removes the bias in those averages.
- **Why efficient.** Changing $$\zeta$$ moves $$\theta^*$$ only along the sensitivity directions $$\partial_\theta y^s$$. The hardest one-dimensional problems are perturbations in those directions, and $$L_2$$ calibration matches the best possible variance along them.
- **Why least squares loses.** Least squares compares the simulator with the data only at the sampled inputs, so the discrepancy at those random points acts like extra noise. $$L_2$$ calibration integrates over all of $$\Omega$$ through $$\hat\zeta$$, and that extra randomness disappears.
- **KOH again.** In the paper's simulation with an imperfect model, the average KOH estimate moved from about $$-0.12$$ to about $$0.003$$ as the noise variance grew from $$0.1$$ to $$1$$, while $$\theta^* \approx -0.18$$. Its limit depends on the noise level, which is hard to justify.

---

## 3. KOH predicts well even when it calibrates badly (*Statistica Sinica*, 2018)

[Tuo and Wu (2018)](https://doi.org/10.5705/ss.202016.0209) ([arXiv](https://arxiv.org/abs/1703.01326)) ask the natural follow-up question: if KOH's calibration parameter goes somewhere arbitrary, is the method useless? The answer is no, as long as the goal is prediction.

- **No noise.** With a Matérn kernel of smoothness $$\nu$$, the KOH predictive mean converges to the true process at rate $$h^\nu$$, and the predictive variance shrinks at the same rate. Crucially, the bound holds **uniformly over every $$\theta$$** in a compact set and over a range of kernel scales.
- **With noise.** The KOH posterior mode solves a penalized least-squares problem. The resulting predictor attains the optimal nonparametric rate, and its predictive variance converges to the true noise variance.
- **No claim about $$\theta$$.** The calibration estimate still converges to the kernel-dependent $$\theta'$$, not to any "true" value.

**Proof idea.** The bound is built from three standard tools: the minimum-norm property of kernel interpolants, the equivalence between Matérn native spaces and Sobolev spaces, and a *sampling inequality* stating that a smooth function vanishing on a dense design must be uniformly small:

$$
\lVert u \rVert_{L_\infty(\Omega)} \le C\, h^\nu\, \lVert u \rVert_{H^{\nu + d/2}(\Omega)} \qquad\text{whenever } u = 0 \text{ on the design}.
$$

**Intuition.** Because the error bound holds for *every* $$\theta$$, it does not matter which $$\theta$$ the method picks: the discrepancy term absorbs whatever the simulator misses. Calibration only improves the constant in front of the rate, never the rate itself. This is the formal version of a point Gramacy makes in [*Surrogates*, Chapter 8](https://bookdown.org/rbg/surrogates/chap8.html): if prediction is the goal, the calibration parameter behaves like a tuning parameter, not the primary quantity of interest.

---

## 4. Projected kernel calibration: efficiency in one step (*SIAM/ASA JUQ*, 2019)

$$L_2$$ calibration works in two steps (estimate $$\zeta$$, then project), which makes it awkward to give it a Bayesian treatment. [Tuo (2019)](https://doi.org/10.1137/17M1128769) ([arXiv](https://arxiv.org/abs/1705.03422)) fixes this by changing only the kernel. Inspired by the orthogonal Gaussian process of [Plumlee (2017)](https://doi.org/10.1080/01621459.2016.1211016), the discrepancy kernel is *projected* so that the discrepancy is orthogonal to the sensitivity directions $$\partial_\theta y^s$$. The resulting one-step, KOH-type estimator is asymptotically normal and exactly as efficient as $$L_2$$ calibration.

**Intuition.** Section 1 showed that KOH's limit is determined by the norm of its discrepancy kernel. The trouble is that a flexible discrepancy can absorb changes in $$\theta$$. If the discrepancy is forbidden from moving in the directions that $$\theta$$ controls, then the only way to explain those directions is through $$\theta$$ itself, and the first-order condition becomes that of the $$L_2$$ projection. The same idea underlies the Bayesian projected calibration of [Xie and Xu (2021)](https://doi.org/10.1080/01621459.2020.1753519).

---

## The common recipe

Every result above follows the same four-step template, and the only real difference between them is *which norm defines the target*.

1. **Name the target** as the minimizer of a population criterion: the $$L_2$$ norm gives $$\theta^*$$, a kernel's native norm gives $$\theta'$$.
2. **Show uniform convergence in $$\theta$$** of the empirical criterion, using interpolation bounds without noise or empirical process theory with noise.
3. **Get consistency** from argmin continuity, which needs a unique, interior minimizer.
4. **Get the rate or the limiting distribution** by Taylor-expanding the first-order condition around the target.

## What this means in practice

- **Decide what you want before you calibrate.** If you want *prediction* of the physical response, standard KOH is well supported: it predicts consistently whatever $$\theta$$ it settles on. If you want an *interpretable parameter* that is meaningful under misspecification, target $$\theta^*$$ with $$L_2$$ calibration, projected kernel calibration or an orthogonal GP.
- **The physical parameter needs more than data.** Recovering a physical constant like $$g$$ in the ball-drop example requires real knowledge about the discrepancy, a point made forcefully by [Brynjarsdóttir and O'Hagan (2014)](https://doi.org/10.1088/0266-5611/30/11/114007).
- **Calibration and prediction can pull apart.** Constraining the discrepancy buys identifiability; leaving it flexible buys predictive fidelity. Much recent work, including deep GP calibration and its discussion in [*Bayesian Analysis*](https://doi.org/10.1214/21-BA1293), is about navigating that trade-off.

## References

- Kennedy, M. C. and O'Hagan, A. (2001). [Bayesian calibration of computer models](https://doi.org/10.1111/1467-9868.00294). *Journal of the Royal Statistical Society, Series B*, 63(3), 425–464.
- Tuo, R. and Wu, C. F. J. (2016). [A theoretical framework for calibration in computer models: parametrization, estimation and convergence properties](https://doi.org/10.1137/151005841). *SIAM/ASA Journal on Uncertainty Quantification*, 4(1), 767–795. [arXiv:1508.07155](https://arxiv.org/abs/1508.07155)
- Tuo, R. and Wu, C. F. J. (2015). [Efficient calibration for imperfect computer models](https://doi.org/10.1214/15-AOS1314). *Annals of Statistics*, 43(6), 2331–2352. [arXiv:1507.07280](https://arxiv.org/abs/1507.07280)
- Tuo, R. and Wu, C. F. J. (2018). [Prediction based on the Kennedy–O'Hagan calibration model: asymptotic consistency and other properties](https://doi.org/10.5705/ss.202016.0209). *Statistica Sinica*, 28, 743–759. [arXiv:1703.01326](https://arxiv.org/abs/1703.01326)
- Tuo, R. (2019). [Adjustments to computer models via projected kernel calibration](https://doi.org/10.1137/17M1128769). *SIAM/ASA Journal on Uncertainty Quantification*. [arXiv:1705.03422](https://arxiv.org/abs/1705.03422)
- Plumlee, M. (2017). [Bayesian calibration of inexact computer models](https://doi.org/10.1080/01621459.2016.1211016). *Journal of the American Statistical Association*, 112(519), 1274–1285.
- Xie, F. and Xu, Y. (2021). [Bayesian projected calibration of computer models](https://doi.org/10.1080/01621459.2020.1753519). *Journal of the American Statistical Association*.
- Brynjarsdóttir, J. and O'Hagan, A. (2014). [Learning about physical parameters: the importance of model discrepancy](https://doi.org/10.1088/0266-5611/30/11/114007). *Inverse Problems*, 30(11), 114007.
- Wendland, H. (2005). [*Scattered Data Approximation*](https://doi.org/10.1017/CBO9780511617539). Cambridge University Press.
- Gramacy, R. B. (2020). [*Surrogates: Gaussian Process Modeling, Design, and Optimization for the Applied Sciences*](https://bookdown.org/rbg/surrogates/). Chapman and Hall/CRC.
- Marmin, S. and Filippone, M. (2022). [Deep Gaussian processes for calibration of computer models (with discussion)](https://doi.org/10.1214/21-BA1293). *Bayesian Analysis*, 17(4), 1301–1350.
