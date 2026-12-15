---
layout: single
title: "What Are We Really Estimating in Computer Model Calibration?"
collection: posts
permalink: /posts/2026-12-15-tuo-wu-calibration-consistency/
date: 2026-12-15
excerpt: "What happens when we try to estimate the unknown parameters of a computer model that we already know is imperfect? A journey through some interesting theoretical results in computer model calibration."
tags: [computer-experiments, calibration, uncertainty quantification, gaussian-processes, RKHS Theory]
mermaid: true
---
{% include toc title="Contents" %}

One of the questions I have spent some time thinking about early, in my research on computer model calibration is: **"what exactly we are estimating when we calibrate an imperfect computer model?"** It sounds like a simple question, but the more you think about it, the more interesting it becomes.

Suppose we drop a ball from different heights and record how long it takes to reach the ground. We have a mathematical model that describes the motion of the ball under gravity, and we would like to use our observations to estimate the acceleration due to gravity, $g$.

Now, suppose our model does not account for air resistance. Since air resistance slows down the ball, we may end up estimating a smaller value of $g$ to compensate for something missing in our model. Would collecting more observations solve this problem? Not necessarily. We may only become more confident about a value of $g$ that is different from its actual value.

A similar example is discussed by Sauer and Gramacy in their discussion of [Marmin and Filippone (2022)](https://doi.org/10.1214/21-BA1293) on deep Gaussian processes for computer model calibration. [Brynjarsdóttir and O'Hagan (2014)](https://doi.org/10.1088/0266-5611/30/11/114007) also discuss this problem extensively and demonstrate the importance of incorporating scientific knowledge about model discrepancy when learning about physical parameters.

This is one of the interesting challenges in computer model calibration. We often work with models that we know are imperfect, yet we want to use these models to learn something about the physical systems they represent. So, what should we expect our calibration methods to estimate?

In this post, I would like to explore this question through a series of beautiful results developed by Rui Tuo and C. F. Jeff Wu. I will also discuss some of the mathematical ideas behind their results, particularly those I find useful in studying the theoretical properties of calibration methods.

## 1. A little background on computer model calibration

Suppose we have a computer model $y^s(\mathbf{x},\boldsymbol{\theta}),$ where $\mathbf{x}$ represents the inputs we can control in an experiment and $\boldsymbol{\theta}$ represents the unknown parameters we would like to estimate. In our falling ball example, $\mathbf{x}$ could represent the height from which the ball is dropped, and $\boldsymbol{\theta}$ could represent the acceleration due to gravity.

Let $\zeta(\mathbf{x})$ denote the true physical process. Suppose we observe noisy realizations of this process at $n$ locations:

$$ y_i^p=\zeta(\mathbf{x}_i)+e_i, \qquad i=1,\ldots,n,$$

where $e_i$ represents measurement noise.

Ideally, we would like to find a value of $\boldsymbol{\theta}$ for which

$$
\zeta(\mathbf{x})
=
y^s(\mathbf{x},\boldsymbol{\theta}).
$$

However, as we saw in our earlier example, such a value may not exist.

One of the most popular approaches to addressing this problem was introduced by [Kennedy and O'Hagan (2001)](https://doi.org/10.1111/1467-9868.00294). Their idea was to introduce an additional function, $\delta(\mathbf{x})$, such that

$$
\zeta(\mathbf{x})
=
y^s(\mathbf{x},\boldsymbol{\theta})
+
\delta(\mathbf{x}).
$$

The function $\delta$ is referred to as the **model discrepancy**. Its role is to account for the differences between the computer model and the physical process. A Gaussian process (GP) is then used to model this unknown function (and on $$y^s$$ when the simulator is expensive).

I find this formulation quite intuitive. **If our computer model cannot explain everything we observe in the physical system, why not introduce another function to account for what is missing?**

*Unfortunately, this introduces another problem.*

If you are new to computer model calibration, I recommend the original paper by Kennedy and O'Hagan and [Chapter 8 of Robert Gramacy's book, Surrogates](https://bookdown.org/rbg/surrogates/chap8.html). The latter is freely available online and provides a nice introduction to calibration from both mathematical and computational perspectives.

## 2. The problem of identifiability

Take another look at the Kennedy–O'Hagan formulation. For any value of $\boldsymbol{\theta}$, we can simply define

$$
\delta_{\boldsymbol{\theta}}(\mathbf{x})
=
\zeta(\mathbf{x})
-
y^s(\mathbf{x},\boldsymbol{\theta}).
$$

Regardless of the value we choose for $\boldsymbol{\theta}$, there is a corresponding discrepancy function that gives us exactly the same physical process.

In other words, we can change the calibration parameter and allow the discrepancy function to compensate for that change. This is what we refer to as the **identifiability problem** in computer model calibration.

Notice that this problem is not necessarily a consequence of having too few observations. Even if we knew the entire physical process $\zeta$, we would still have to decide which combination of the calibration parameter and the discrepancy function to use.

Brynjarsdóttir and O'Hagan (2014) provide some interesting examples of how this confounding between the calibration parameters and the discrepancy function can affect our ability to learn about physical parameters.

This brings us back to our original question: **what should our calibration estimator converge to as we collect more observations?**

## 3. Finding a target for calibration

In their paper, [A theoretical framework for calibration in computer models: Parametrization, estimation and convergence properties](https://arxiv.org/abs/1508.07155), Tuo and Wu (2016) propose a rather natural answer to this question.

Instead of searching for a parameter that makes the computer model exactly equal to the physical process, why not find the parameter that makes the computer model as close as possible to it?

They define the calibration parameter as

$$
\boldsymbol{\theta}_{L_2}
=
\arg\min_{\boldsymbol{\theta}\in\Theta}
\int_\Omega
\left[
\zeta(\mathbf{x})
-
y^s(\mathbf{x},\boldsymbol{\theta})
\right]^2
d\mathbf{x}.
$$

This is referred to as the $L_2$ calibration parameter.

Geometrically, we can think of this as projecting the physical process onto the family of functions that our computer model can represent.

### 3.1 A simple example

Let us consider a simple example from [Plumlee (2017)](https://doi.org/10.1080/01621459.2016.1211016), which I have also used in studying the properties of some calibration methods in my research.

Suppose our computer model is given by

$$
y^s(x,\theta)=\theta x,
\qquad x\in[0,1],
$$

and the true physical process is

$$
\zeta(x)=4x+x\sin(5x).
$$

I like this example because, despite its simplicity, it illustrates several of the challenges we encounter when calibrating much more complicated computer models. Our computer model is a straight line, whereas the physical process has a nonlinear component. Clearly, there is no value of $\theta$ for which the two functions are identical over the entire input space.

However, we can find the straight line that best approximates the physical process in the $L_2$ sense. To do this, we solve

$$
\theta_{L_2}
=
\arg\min_{\theta\in\mathbb{R}}
\int_0^1
\left[
4x+x\sin(5x)-\theta x
\right]^2dx.
$$

Differentiating with respect to $\theta$ and equating the derivative to zero gives

$$
\theta_{L_2}
=
\frac{
\int_0^1 x\zeta(x)dx
}{
\int_0^1 x^2dx
}.
$$

Substituting our physical process into this expression, we obtain

$$
\begin{aligned}
\theta_{L_2}
&=
4+3\int_0^1x^2\sin(5x)dx\\
&\approx3.5653.
\end{aligned}
$$

Although our computer model is imperfect, we now have a well-defined parameter to estimate.

We can generate observations from $\zeta$, apply different calibration methods, and investigate whether their estimates approach $3.5653$ as the number of observations increases.

A calibration estimator that converges to this target is said to be *$L_2$-consistent*. **The next question is whether the Kennedy–O'Hagan approach actually does this.**

### 3.2 Where does the Kennedy–O'Hagan estimator converge?

This is where things get particularly interesting!

For simplicity, suppose we can observe the physical process without measurement noise. Let

$$
\epsilon(\mathbf{x},\boldsymbol{\theta})
=
\zeta(\mathbf{x})
-
y^s(\mathbf{x},\boldsymbol{\theta})
$$

denote the discrepancy associated with a particular calibration parameter. Under the simplified Kennedy–O'Hagan likelihood formulation studied by Tuo and Wu (2016), with a fixed discrepancy correlation kernel, the calibration estimator can be written as

$$
\widehat{\boldsymbol{\theta}}_{\mathrm{KOH}}
=
\arg\min_{\boldsymbol{\theta}\in\Theta}
\boldsymbol{\epsilon}_{\boldsymbol{\theta}}^\top
\mathbf{\Phi}^{-1}
\boldsymbol{\epsilon}_{\boldsymbol{\theta}},
$$

where $\mathbf{\Phi}$ is the correlation matrix of the discrepancy GP and $\boldsymbol{\epsilon}_{\boldsymbol{\theta}}$ is the vector of discrepancies evaluated at the observed locations. To understand what happens to this estimator, we need a little background on **reproducing kernel Hilbert spaces (RKHS)** (you can check my [blog](https://andrewsboahen.github.io/posts/2199-01-01-future-post/) for a more extended review).

Every positive definite kernel $\Phi$ has an associated function space, denoted here by $\mathcal{N}_{\Phi}$, with its own norm. One way to think about this norm is that it measures the complexity of a function relative to the kernel. A function that is considered simple by one kernel may be considered quite complex by another.

An interesting property of kernel interpolation is that

$$
\boldsymbol{\epsilon}_{\boldsymbol{\theta}}^\top
\mathbf{\Phi}^{-1}
\boldsymbol{\epsilon}_{\boldsymbol{\theta}}
=
\|\widehat{\epsilon}_{\boldsymbol{\theta}}\|^2_{\mathcal{N}_{\Phi}},
$$

where $\widehat{\epsilon}_{\boldsymbol{\theta}}$ is the kernel interpolant of the observed discrepancies.

So, what the Kennedy–O'Hagan estimator is doing in this setting is minimizing the RKHS norm of the interpolated discrepancy. Tuo and Wu show that, under some regularity assumptions, as our experimental design becomes increasingly dense,

$$
\widehat{\boldsymbol{\theta}}_{\mathrm{KOH}}
\longrightarrow
\boldsymbol{\theta}',
$$

where

$$
\boldsymbol{\theta}'
=
\arg\min_{\boldsymbol{\theta}\in\Theta}
\|\epsilon(\cdot,\boldsymbol{\theta})\|^2_{\mathcal{N}_{\Phi}}.
$$

Compare this with our earlier definition of $\boldsymbol{\theta}_{L_2}$. The two expressions look very similar. The difference is in the norm being minimized.

While $\boldsymbol{\theta}_{L_2}$ minimizes the integrated squared discrepancy, $\boldsymbol{\theta}'$ minimizes the RKHS norm of the discrepancy.

In general,

$$
\boldsymbol{\theta}'\neq\boldsymbol{\theta}_{L_2}.
$$

**This means that the limiting value of our calibration estimator can depend on the kernel we choose for the discrepancy GP.**

For instance, a kernel may strongly penalize rapidly varying functions. The calibration procedure may therefore prefer a parameter that leaves behind a smooth but relatively large discrepancy over one that produces a smaller but more oscillatory discrepancy.

I think this is a particularly important result. **We often think of the covariance kernel as something we choose to help us model an unknown function. Here, the choice of kernel can also determine what parameter we are estimating.**

### 3.3 A little bit of the mathematics behind the result

One of the things I like about this proof is how it connects the properties of kernel interpolation to the consistency of a statistical estimator.

The kernel interpolant satisfies the orthogonal decomposition

$$
\begin{aligned}
\|\epsilon_{\boldsymbol{\theta}}\|^2_{\mathcal{N}_{\Phi}}
={}&
\|\widehat{\epsilon}_{\boldsymbol{\theta}}\|^2_{\mathcal{N}_{\Phi}}
+
\|\epsilon_{\boldsymbol{\theta}}
-\widehat{\epsilon}_{\boldsymbol{\theta}}\|^2_{\mathcal{N}_{\Phi}}.
\end{aligned}
$$

This is essentially the Pythagorean theorem, but in a function space.

To establish convergence of the calibration estimator, the authors show that the last term becomes sufficiently small, uniformly over the calibration parameter space.

Consequently, the objective function we minimize using finitely many observations approaches the population objective

$$
\|\epsilon_{\boldsymbol{\theta}}\|^2_{\mathcal{N}_{\Phi}}.
$$

Under appropriate conditions, including the uniqueness of the population minimizer, the minimizer of the estimated objective then converges to the minimizer of the population objective.

This idea of establishing uniform convergence of an objective function and subsequently establishing convergence of its minimizer appears quite often in statistical theory. We will encounter a similar idea in the other results.

For readers interested in understanding these interpolation properties in more detail, I recommend Holger Wendland's book, [Scattered Data Approximation (2005)](https://doi.org/10.1017/CBO9780511617539).

Several of the mathematical tools used by Tuo and Wu in establishing their consistency results come from approximation theory. I find this connection particularly interesting because it shows how results developed for approximating functions can be used to establish the convergence properties of statistical estimators.

### 3.4 Can we make KOH $L_2$-consistent?

Interestingly, Tuo and Wu show that we can recover $L_2$ consistency by changing the correlation length of the discrepancy GP as more observations become available.

Suppose our kernel has the form

$$
R(\mathbf{x};\phi)
=
R(\phi\mathbf{x};1).
$$

Here, increasing $\phi$ corresponds to decreasing the correlation length.

Under additional regularity assumptions, the authors establish $L_2$ consistency when

$$
\phi_n\to\infty
\qquad\text{and}\qquad
\phi_n h(D_n)\to0,
$$

where $h(D_n)$ is the fill distance of our experimental design.

If you are unfamiliar with fill distance, it is defined as

$$
h(D_n)
=
\sup_{\mathbf{x}\in\Omega}
\min_{\mathbf{x}_i\in D_n}
\|\mathbf{x}-\mathbf{x}_i\|.
$$

It essentially measures how far the most poorly covered location in our input space is from the nearest observation. The better our design covers the input space, the smaller the fill distance becomes.

The two conditions above are quite intuitive when considered together. We want the correlation length to decrease, but we also need enough observations to capture the increasingly local behavior of the discrepancy GP.

Mathematically, under the conditions considered in the paper, an appropriately normalized RKHS norm approaches the $L_2$ norm as the correlation length decreases.

There is, however, a practical limitation. The result does not guarantee that estimating the correlation length using maximum likelihood will automatically satisfy these conditions.

Also, if the discrepancy function is smooth, using a very short correlation length may not be particularly desirable for prediction.

So why not estimate the $L_2$ calibration parameter directly?

### 3.5 The direct $L_2$ calibration approach

The idea is simple.

We first construct an estimate, $\widehat{\zeta}$, of the physical process using the available observations. We then find the computer model that is closest to this estimate:

$$
\widehat{\boldsymbol{\theta}}_{L_2}
=
\arg\min_{\boldsymbol{\theta}\in\Theta}
\|\widehat{\zeta}
-
y^s(\cdot,\boldsymbol{\theta})\|_{L_2(\Omega)}^2.
$$

The authors show that this estimator is $L_2$-consistent under suitable assumptions.

They also establish convergence rates that depend on the smoothness of the functions involved and how well the experimental design covers the input space.

For instance, under the conditions considered in the paper, a kernel with $2k$ continuous derivatives gives a calibration error of order

$$
\|\widehat{\boldsymbol{\theta}}_{L_2}
-
\boldsymbol{\theta}_{L_2}\|
=
O(h^k),
$$

with an improved rate of $O(h^{2k})$ under stronger smoothness conditions.

These results establish a nice connection between function approximation and parameter estimation. The better we can approximate the physical process, the better we can estimate its projection onto the family of computer models, provided the calibration problem is sufficiently regular.

## 4. What happens when our observations are noisy?

So far, we have assumed that the physical process can be observed without measurement noise.

Of course, this is rarely the case in practice.

In their paper, [Efficient calibration for imperfect computer models](https://arxiv.org/abs/1507.07280), published in the *Annals of Statistics* in 2015, Tuo and Wu investigate the statistical properties of $L_2$ calibration when the physical observations are noisy.

Their proposed procedure still consists of two steps.

First, estimate the physical process using kernel ridge regression:

$$
\widehat{\zeta}
=
\arg\min_{f\in\mathcal{N}_{\Phi}}
\left\{
\frac{1}{n}
\sum_{i=1}^n
(y_i^p-f(\mathbf{x}_i))^2
+
\lambda_n\|f\|_{\mathcal{N}_{\Phi}}^2
\right\}.
$$

The regularization parameter $\lambda_n$ controls the trade-off between fitting the observations and the complexity of the estimated function.

If you have worked with Gaussian process regression before, this formulation may look familiar. With an appropriate choice of regularization parameter, it gives the same estimate as the posterior mean of a zero-mean GP regression model with Gaussian measurement noise.

The second step is to solve

$$
\widehat{\boldsymbol{\theta}}_{L_2}
=
\arg\min_{\boldsymbol{\theta}\in\Theta}
\|\widehat{\zeta}
-
\widehat{y}^s(\cdot,\boldsymbol{\theta})\|_{L_2(\Omega)}^2.
$$

Here, $\widehat{y}^s$ represents a surrogate for the computer model if the computer model itself is expensive to evaluate.

### 4.1 An interesting asymptotic result

One might expect that since $\widehat{\zeta}$ is a nonparametric estimator, the calibration estimator would also converge at a nonparametric rate.

This is not what happens.

Under appropriate assumptions on the physical process, experimental design, computer model, and regularization parameter, Tuo and Wu show that

$$
\sqrt{n}
\left(
\widehat{\boldsymbol{\theta}}_{L_2}
-
\boldsymbol{\theta}_{L_2}
\right)
\xrightarrow{d}
\mathcal{N}
\left(
\mathbf{0},
4\sigma^2
\mathbf{V}^{-1}
\mathbf{W}
\mathbf{V}^{-1}
\right).
$$

Here, $\sigma^2$ is the variance of the measurement noise, and $\mathbf{V}$ is the Hessian of the population $L_2$ objective evaluated at $\boldsymbol{\theta}_{L_2}$:

$$
\mathbf{V}
=
\left.
\mathbb{E}
\left[
\frac{\partial^2}
{\partial\boldsymbol{\theta}
\partial\boldsymbol{\theta}^\top}
\left\{
\zeta(\mathbf{x})
-
y^s(\mathbf{x},\boldsymbol{\theta})
\right\}^2
\right]
\right|_{\boldsymbol{\theta}
=\boldsymbol{\theta}_{L_2}},
$$

and

$$
\mathbf{W}
=
\mathbb{E}
\left[
\frac{\partial y^s(\mathbf{x},\boldsymbol{\theta}_{L_2})}
{\partial\boldsymbol{\theta}}
\frac{\partial y^s(\mathbf{x},\boldsymbol{\theta}_{L_2})^\top}
{\partial\boldsymbol{\theta}}
\right].
$$

The expectations here are taken with respect to the uniform distribution on $\Omega$.

In other words, we can estimate the calibration parameter at the usual parametric rate of $n^{-1/2}$, even though we are estimating the physical process nonparametrically.

Why is this possible?

The calibration parameter does not require us to estimate every feature of the physical process equally well. Rather, it depends on certain integrated quantities involving the physical process and the derivatives of the computer model.

In particular, quantities of the form

$$
\int_\Omega
\widehat{\zeta}(\mathbf{x})
\frac{\partial y^s(\mathbf{x},\boldsymbol{\theta})}
{\partial\boldsymbol{\theta}}
d\mathbf{x}
$$

play an important role.

Estimating these integrated quantities can be considerably easier than estimating the entire function.

Think about estimating the mean of an unknown probability distribution. We may not be able to estimate its entire density very accurately, but we can still estimate its mean at the parametric rate, provided its variance is finite.

A similar idea is at work here.

### 4.2 How do they obtain this result?

For those interested in the mathematics, the authors establish an asymptotic representation of the form

$$
\begin{aligned}
&
\widehat{\boldsymbol{\theta}}_{L_2}
-
\boldsymbol{\theta}_{L_2}
\\
&\quad =
2\mathbf{V}^{-1}
\frac{1}{n}
\sum_{i=1}^n
e_i
\frac{\partial y^s(\mathbf{x}_i,\boldsymbol{\theta}_{L_2})}
{\partial\boldsymbol{\theta}}
+
o_p(n^{-1/2}).
\end{aligned}
$$

Obtaining this representation is the difficult part of the proof.

The authors combine the first-order conditions of the kernel ridge regression estimator and the calibration estimator, together with some empirical process arguments.

Among the conditions used in their analysis are restrictions on the regularization parameter, including

$$
\lambda_n=o(n^{-1/2}),
$$

as well as conditions on the accuracy of the computer model surrogate when the computer model is expensive to evaluate.

Once we have the asymptotic representation, however, the asymptotic normality result follows from the central limit theorem.

What I particularly like about this result is that the complicated problem of estimating a parameter through an unknown function eventually reduces to studying an average of independent random variables.

### 4.3 Why not just use least squares?

At this point, you might be wondering why we need to estimate the physical process first.

Why not simply solve

$$
\widehat{\boldsymbol{\theta}}_{\mathrm{LS}}
=
\arg\min_{\boldsymbol{\theta}\in\Theta}
\sum_{i=1}^n
\left[
y_i^p-y^s(\mathbf{x}_i,\boldsymbol{\theta})
\right]^2?
$$

This is certainly a reasonable approach. In fact, the authors show that least squares is also $L_2$-consistent under suitable conditions.

The difference is in the asymptotic variance.

To understand this, let

$$
\delta_{L_2}(\mathbf{x})
=
\zeta(\mathbf{x})
-
y^s(\mathbf{x},\boldsymbol{\theta}_{L_2})
$$

and

$$
\mathbf{s}(\mathbf{x})
=
\frac{\partial y^s(\mathbf{x},\boldsymbol{\theta}_{L_2})}
{\partial\boldsymbol{\theta}}.
$$

Under the conditions considered in the paper, the asymptotic covariance matrix of the least squares estimator can be expressed as

$$
4\mathbf{V}^{-1}
\left(
\sigma^2\mathbf{W}
+
\mathbb{E}
\left[
\delta_{L_2}^2(\mathbf{x})
\mathbf{s}(\mathbf{x})
\mathbf{s}(\mathbf{x})^\top
\right]
\right)
\mathbf{V}^{-1}.
$$

Compare this with the asymptotic covariance matrix of the two-step $L_2$ calibration estimator:

$$
4\sigma^2
\mathbf{V}^{-1}
\mathbf{W}
\mathbf{V}^{-1}.
$$

The additional term in the least squares covariance comes from the discrepancy between the computer model and the physical process.

When the computer model is imperfect, the discrepancies evaluated at the randomly sampled input locations can introduce an additional source of variability into the least squares estimator.

The two-step $L_2$ calibration approach avoids this additional source of asymptotic variability.

Furthermore, under normally distributed measurement errors and the regularity conditions considered in the paper, the $L_2$ calibration estimator is shown to be semiparametrically efficient.

This means that it achieves the best possible asymptotic covariance bound among regular estimators of the $L_2$ calibration parameter in the statistical model considered.

## 5. Can a calibration method estimate the wrong parameter and still predict well?

This is another question I find particularly interesting.

We have established that the conventional Kennedy–O'Hagan estimator is not generally $L_2$-consistent. Does that mean we should stop using the method?

Not quite.

In [Prediction based on the Kennedy–O'Hagan calibration model: Asymptotic consistency and other properties](https://arxiv.org/abs/1703.01326), Tuo and Wu (2018) investigate the predictive properties of the Kennedy–O'Hagan framework.

Their results demonstrate that a method can be inconsistent in estimating the calibration parameter and still be consistent in predicting the physical process.

To see why, recall that our prediction of the physical process is not based solely on

$$
y^s(\mathbf{x},\widehat{\boldsymbol{\theta}}).
$$

We also have the estimated discrepancy function:

$$
\widehat{\zeta}(\mathbf{x})
=
y^s(\mathbf{x},\widehat{\boldsymbol{\theta}})
+
\widehat{\delta}(\mathbf{x}).
$$

Even if $\widehat{\boldsymbol{\theta}}$ is far from $\boldsymbol{\theta}_{L_2}$, the discrepancy function can compensate for the differences between the calibrated computer model and the physical process.

Going back to our straight-line example, we may choose a slope different from $3.5653$ and still accurately reconstruct the nonlinear physical process by estimating an appropriate discrepancy function.

### 5.1 What do the theoretical results say?

For noiseless physical observations and a Matérn discrepancy kernel with smoothness parameter $\nu$, the authors establish prediction error bounds of the form

$$
\sup_{\mathbf{x}\in\Omega}
|\widehat{\zeta}(\mathbf{x})-\zeta(\mathbf{x})|
\leq
Ch(D_n)^\nu
$$

under suitable assumptions.

The particularly interesting aspect of this result is that the bound holds uniformly over the calibration parameter space considered in the paper.

Therefore, the convergence of the predictor does not require the convergence of the calibration estimator to $\boldsymbol{\theta}_{L_2}$.

The authors also investigate prediction with noisy observations and establish optimal nonparametric convergence rates under their assumptions.

### 5.2 A mathematical idea I find useful

One of the tools used in establishing these prediction bounds is a sampling inequality.

Suppose we have a sufficiently smooth function $u$ that is zero at all our observed input locations. Then, under appropriate conditions, we have an inequality of the form

$$
\|u\|_{L_\infty(\Omega)}
\leq
Ch(D_n)^\nu
\|u\|_{H^{\nu+d/2}(\Omega)}.
$$

Here, $H^{\nu+d/2}(\Omega)$ is a Sobolev space that characterizes the smoothness of the function, and $d$ is the dimension of the input space.

Although the expression looks a little intimidating, the idea is quite simple.

If a smooth function is zero at many locations that are sufficiently close to one another, there is a limit to how much the function can vary between those locations, provided its smoothness norm remains bounded.

As the design becomes denser, the function is forced to become smaller everywhere.

Combining this observation with the relationship between Matérn kernels and Sobolev spaces allows the authors to establish prediction error bounds.

Wendland (2005) provides a detailed treatment of many of the approximation-theoretic tools underlying these arguments.

I find these arguments particularly useful when studying the predictive properties of Gaussian process-based calibration methods.

The broader lesson from this paper is that we should distinguish between two objectives:

- Learning the unknown parameters of a computer model.
- Predicting the physical process represented by the computer model.

These objectives are related, but achieving one does not necessarily mean we have achieved the other.

Gramacy makes a related observation in [Chapter 8 of Surrogates](https://bookdown.org/rbg/surrogates/chap8.html). When our primary objective is prediction, we may think of the calibration parameter as another parameter that helps us construct a good predictor, rather than necessarily assigning it a physical interpretation.

The work of Tuo and Wu (2018) provides a theoretical justification for this perspective under the conditions considered in their paper.

Of course, if we are interested in learning something about the physical system through the estimated calibration parameters, accurate predictions alone may not be sufficient.

## 6. What if we restrict what the discrepancy function can learn?

Recall that the identifiability problem arises because the discrepancy function can compensate for changes in the calibration parameter.

What if we prevent the discrepancy function from doing that?

This is the idea behind orthogonal Gaussian processes and projected kernel calibration.

In [Adjustments to computer models via projected kernel calibration](https://arxiv.org/abs/1705.03422), Tuo (2019) develops a calibration approach that modifies the discrepancy kernel to achieve the desirable statistical properties of $L_2$ calibration.

The approach is closely related to the orthogonal GP calibration method introduced by [Plumlee (2017)](https://doi.org/10.1080/01621459.2016.1211016).

To understand the idea, let us return to the definition of our $L_2$ calibration parameter:

$$
\boldsymbol{\theta}_{L_2}
=
\arg\min_{\boldsymbol{\theta}\in\Theta}
\int_\Omega
[\zeta(\mathbf{x})
-
y^s(\mathbf{x},\boldsymbol{\theta})]^2
d\mathbf{x}.
$$

Assuming the minimizer lies in the interior of the parameter space and we can differentiate under the integral, differentiating the objective function with respect to $\boldsymbol{\theta}$ gives

$$
\int_\Omega
\delta_{\boldsymbol{\theta}_{L_2}}(\mathbf{x})
\frac{\partial y^s(\mathbf{x},\boldsymbol{\theta}_{L_2})}
{\partial\boldsymbol{\theta}}
d\mathbf{x}
=
\mathbf{0}.
$$

Notice what this expression is telling us.

At the $L_2$ calibration parameter, the discrepancy function is orthogonal to the derivatives of the computer model with respect to the calibration parameters.

These derivatives describe how the computer model changes when we vary its calibration parameters. They are often referred to as sensitivity functions.

### 6.1 Returning to our straight-line example

For our computer model

$$
y^s(x,\theta)=\theta x,
$$

we have

$$
\frac{\partial y^s(x,\theta)}{\partial\theta}=x.
$$

Therefore, the orthogonality condition becomes

$$
\int_0^1
x\delta_\theta(x)dx=0.
$$

Since

$$
\delta_\theta(x)
=
\zeta(x)-\theta x,
$$

we obtain

$$
\int_0^1x[\zeta(x)-\theta x]dx=0.
$$

Solving for $\theta$ gives

$$
\theta
=
\frac{\int_0^1x\zeta(x)dx}
{\int_0^1x^2dx}
=
\theta_{L_2}.
$$

We have recovered exactly the same parameter we obtained earlier by minimizing the $L_2$ distance.

This is a beautiful connection.

Instead of explicitly minimizing the $L_2$ distance, we can use a property that the discrepancy function must satisfy at the $L_2$ calibration parameter.

### 6.2 How do we incorporate this into a Gaussian process?

Suppose $K$ is a covariance kernel that we would ordinarily use to model the discrepancy function.

Let

$$
\mathbf{s}_{\boldsymbol{\theta}}(\mathbf{x})
=
\frac{\partial y^s(\mathbf{x},\boldsymbol{\theta})}
{\partial\boldsymbol{\theta}}
$$

denote the sensitivity functions.

We can construct a modified kernel of the form

$$
K_{\boldsymbol{\theta}}^\perp
(\mathbf{x},\mathbf{x}')
=
K(\mathbf{x},\mathbf{x}')
-
\mathbf{h}_{\boldsymbol{\theta}}(\mathbf{x})^\top
\mathbf{H}_{\boldsymbol{\theta}}^{-1}
\mathbf{h}_{\boldsymbol{\theta}}(\mathbf{x}'),
$$

where

$$
\mathbf{h}_{\boldsymbol{\theta}}(\mathbf{x})
=
\int_\Omega
\mathbf{s}_{\boldsymbol{\theta}}(\boldsymbol{\xi})
K(\boldsymbol{\xi},\mathbf{x})
d\boldsymbol{\xi}
$$

and

$$
\begin{aligned}
\mathbf{H}_{\boldsymbol{\theta}}
={}&
\int_\Omega\int_\Omega
\mathbf{s}_{\boldsymbol{\theta}}(\boldsymbol{\xi})
K(\boldsymbol{\xi},\boldsymbol{\xi}')
\\
&\qquad\times
\mathbf{s}_{\boldsymbol{\theta}}(\boldsymbol{\xi}')^\top
d\boldsymbol{\xi}
d\boldsymbol{\xi}'.
\end{aligned}
$$

Assuming $\mathbf{H}_{\boldsymbol{\theta}}$ is nonsingular and the relevant integrals exist, a zero-mean Gaussian process with this covariance kernel satisfies

$$
\int_\Omega
\delta(\mathbf{x})
\mathbf{s}_{\boldsymbol{\theta}}(\mathbf{x})
d\mathbf{x}
=
\mathbf{0}
$$

almost surely.

This is the idea behind the orthogonal discrepancy GP construction in Plumlee (2017).

Essentially, we restrict the discrepancy function from explaining variations along the directions controlled by the calibration parameters.

Tuo (2019) incorporates a related orthogonality idea through projected kernels. Under suitable assumptions, the paper establishes consistency and asymptotic normality for the appropriate projected kernel calibration estimator, with the same semiparametric efficiency bound as the two-step $L_2$ calibration estimator.

What makes this particularly appealing is that we can retain a one-step calibration framework while recovering the desirable theoretical properties of $L_2$ calibration.

For nonlinear computer models, however, the orthogonality condition alone does not necessarily guarantee that we have found the global $L_2$ minimizer. It is a first-order condition and may also be satisfied at other stationary points of the $L_2$ objective.

This is one reason the additional assumptions in the theoretical results are important.

### 6.3 Other interesting developments

The idea of using projections and orthogonality to address the identifiability problem in computer model calibration appears in several interesting papers.

In [Bayesian calibration of inexact computer models](https://doi.org/10.1080/01621459.2016.1211016), Plumlee (2017) constructs a Gaussian process prior for the discrepancy function that is orthogonal to the gradient of the computer model with respect to the calibration parameters.

Tuo (2019) explores a related idea through projected kernels and studies the asymptotic properties of the resulting calibration estimator.

Another interesting contribution is the work of [Xie and Xu (2021)](https://doi.org/10.1080/01621459.2020.1753519) on Bayesian projected calibration. Rather than directly modifying the discrepancy kernel, they construct a Bayesian approach to inference on the $L_2$ projection parameter.

Although these methods approach the problem differently, they share a common motivation: we would like to account for the imperfections in our computer models while maintaining a meaningful interpretation of the calibration parameters.

Some of these ideas have also influenced how I think about identifiability in non-additive calibration models.

## 7. Putting the results together

Let us take a moment to appreciate how these ideas have developed.

We started with the Kennedy–O'Hagan framework, which introduced a flexible discrepancy function to account for the imperfections in a computer model.

We then realized that this flexibility makes it difficult to identify the calibration parameters.

Tuo and Wu addressed this by defining the $L_2$ calibration parameter and showing that conventional Kennedy–O'Hagan calibration generally converges to a different target in the setting they studied.

They also established that directly estimating the $L_2$ calibration parameter gives us an estimator that is not only consistent but also asymptotically efficient under appropriate conditions.

Interestingly, they showed that the Kennedy–O'Hagan framework remains useful for prediction, despite its limitations in parameter estimation.

Finally, by introducing orthogonality into the discrepancy model, we can construct calibration methods that address the confounding problem while retaining much of the flexibility of Gaussian process-based calibration.

Here is a quick summary of the results. The properties listed in the table are understood to hold under the respective assumptions of the papers.

| Method | Calibration target | Main theoretical property |
|:---|:---|:---|
| Conventional KOH | Kernel-dependent target in the fixed-kernel setting | Prediction consistency |
| Modified KOH | $\boldsymbol{\theta}_{L_2}$ | Consistency with a prescribed shrinking correlation length |
| Least squares | $\boldsymbol{\theta}_{L_2}$ | Consistency |
| Two-step $L_2$ calibration | $\boldsymbol{\theta}_{L_2}$ | Consistency and semiparametric efficiency |
| Projected kernel calibration | $\boldsymbol{\theta}_{L_2}$ | Consistency and semiparametric efficiency in a one-step framework |

## 8. Some thoughts from my research

Much of the discussion in this post is based on additive calibration models, where we assume that the differences between the computer model and the physical process can be represented as

$$
\zeta(\mathbf{x})
=
y^s(\mathbf{x},\boldsymbol{\theta})
+
\delta(\mathbf{x}).
$$

But what if the relationship between the computer model and the physical process is more complicated?

For instance, what if we instead consider a non-additive calibration model of the form

$$
\zeta(\mathbf{x})
=
g(\mathbf{x},y^s(\mathbf{x},\boldsymbol{\theta})),
$$

where $g$ is an unknown function?

Notice that the additive calibration model is a special case of this formulation, obtained by setting

$$
g(\mathbf{x},z)=z+\delta(\mathbf{x}).
$$

However, the more general formulation allows us to model nonlinear relationships between the computer model and the physical process.

An interesting paper in this direction is [Deep Gaussian processes for calibration of computer models](https://doi.org/10.1214/21-BA1293) by Marmin and Filippone (2022). I also recommend reading the discussions accompanying the paper, as they raise several interesting questions about identifiability, prediction, and the interpretation of calibration parameters in more flexible calibration models.

This is one of the directions I have been exploring in my research.

Such a formulation provides additional flexibility in modeling the relationship between the computer model and the physical process. However, this flexibility also brings us back to the same fundamental questions we have discussed throughout this post.

What should the calibration parameter represent?

Can we construct a method that consistently estimates this parameter?

What happens to our predictive performance when we impose restrictions to achieve identifiability?

And how should we collect additional computer model evaluations and physical observations if we care about both calibration and prediction?

The last question is particularly interesting to me. Most of the theoretical results we have discussed assume that we are given a set of observations and are interested in what happens as the number of observations increases.

In practice, however, collecting these observations can be expensive. We may have a limited budget and need to decide not only where to collect the next observation but also whether it should be a physical observation or a computer model evaluation.

This introduces another interesting problem: active learning for computer model calibration.

A location that is useful for improving our prediction of the physical process may not necessarily be the most useful location for learning about the calibration parameters.

Understanding this trade-off, particularly in non-additive calibration models, is one of the problems I have been working on.

I also find it interesting how seemingly different mathematical tools come together in addressing these problems. Gaussian processes, functional analysis, approximation theory, optimization, and asymptotic statistics all have a role to play.

I hope to share more of my work on some of these questions in subsequent posts!

## 9. Final thoughts

Going back to our falling ball example, we now have a better understanding of why collecting more observations may not necessarily help us recover the actual acceleration due to gravity.

The $L_2$ calibration parameter gives us the value of $g$ that makes our imperfect computer model the best approximation to the physical process under a particular criterion. This value need not be the actual gravitational acceleration.

If recovering the physical parameter itself is important, we may need additional scientific knowledge about the missing physics. This is discussed quite nicely by [Brynjarsdóttir and O'Hagan (2014)](https://doi.org/10.1088/0266-5611/30/11/114007).

For me, one of the biggest lessons from these papers is that before worrying about how well an estimator performs, it is worth spending some time thinking about what we actually want it to estimate.

Sometimes, defining the right target is just as interesting as developing the method for estimating it.

Thanks for reading!

---

## References and further reading

If you enjoyed this post and would like to explore some of the ideas in more detail, here are the papers and books I have referred to throughout the discussion.

### Computer model calibration

- Kennedy, M. C., and O'Hagan, A. (2001). [Bayesian calibration of computer models](https://doi.org/10.1111/1467-9868.00294). *Journal of the Royal Statistical Society: Series B*, 63(3), 425–464.

- Brynjarsdóttir, J., and O'Hagan, A. (2014). [Learning about physical parameters: The importance of model discrepancy](https://doi.org/10.1088/0266-5611/30/11/114007). *Inverse Problems*, 30(11), 114007.

### Consistency, efficiency, and prediction

- Tuo, R., and Wu, C. F. J. (2016). [A theoretical framework for calibration in computer models: Parametrization, estimation and convergence properties](https://doi.org/10.1137/151005841). *SIAM/ASA Journal on Uncertainty Quantification*, 4(1), 767–795. [arXiv version](https://arxiv.org/abs/1508.07155).

- Tuo, R., and Wu, C. F. J. (2015). [Efficient calibration for imperfect computer models](https://doi.org/10.1214/15-AOS1314). *Annals of Statistics*, 43(6), 2331–2352. [arXiv version](https://arxiv.org/abs/1507.07280).

- Tuo, R., and Wu, C. F. J. (2018). [Prediction based on the Kennedy–O'Hagan calibration model: Asymptotic consistency and other properties](https://doi.org/10.5705/ss.202016.0209). *Statistica Sinica*, 28, 743–759. [arXiv version](https://arxiv.org/abs/1703.01326).

### Orthogonality and projected calibration

- Plumlee, M. (2017). [Bayesian calibration of inexact computer models](https://doi.org/10.1080/01621459.2016.1211016). *Journal of the American Statistical Association*, 112(519), 1274–1285.

- Tuo, R. (2019). [Adjustments to computer models via projected kernel calibration](https://doi.org/10.1137/17M1128769). *SIAM/ASA Journal on Uncertainty Quantification*. [arXiv version](https://arxiv.org/abs/1705.03422).

- Xie, F., and Xu, Y. (2021). [Bayesian projected calibration of computer models](https://doi.org/10.1080/01621459.2020.1753519). *Journal of the American Statistical Association*.

### Beyond additive calibration

- Marmin, S., and Filippone, M. (2022). [Deep Gaussian processes for calibration of computer models (with discussion)](https://doi.org/10.1214/21-BA1293). *Bayesian Analysis*, 17(4), 1301–1350.

### Some useful books

- Wendland, H. (2005). [Scattered Data Approximation](https://doi.org/10.1017/CBO9780511617539). Cambridge University Press.

- Gramacy, R. B. (2020). [Surrogates: Gaussian Process Modeling, Design, and Optimization for the Applied Sciences](https://bookdown.org/rbg/surrogates/). Chapman and Hall/CRC. Freely available online.
