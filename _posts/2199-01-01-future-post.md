---
title: 'Future Blog Post: A Note on The Connections & Equivalences of Gaussian Processes and Reproducing Kernels'
date: 2026-08-26
permalink: /posts/2199-01-01-future-post/
tags: [ Reproducing Kernel Hilbert Spaces, Gaussian Hilbert Spaces, Orthogonal Basis Expansions]
mermaid: true
---

<!--This post will show up by default. To disable scheduling of future posts, edit `config.yml` and set `future: false`.-->

* TOC
{:toc}

# A Note on the Connections and Equivalences of Gaussian Processes and Reproducing Kernels

Gaussian processes (GPs) and reproducing kernel Hilbert spaces (RKHSs) appear in many areas of statistics, machine learning, and applied mathematics. If you have worked with Gaussian process regression, kernel methods, or computer experiments, you have probably encountered both concepts. What may not always be obvious is how closely they are connected.

In Gaussian process regression, we use a kernel to describe how the values of a random function are related. In an RKHS, we use a kernel to construct a space of functions and measure their complexity. These seem like two different ideas, yet they are connected through a beautiful mathematical relationship.

One of the interesting things about this connection is that it allows us to study the same statistical problem from two perspectives. We can approach it probabilistically, using Gaussian processes, or geometrically, using Hilbert spaces. In certain settings, these two approaches even lead to exactly the same estimator.

In this post, I want to explore these connections, beginning with the basic definitions and gradually working toward the equivalence between a Gaussian Hilbert space and an RKHS. Along the way, we will also discuss a subtle but important fact: **a sample path from a Gaussian process does not generally belong to the RKHS associated with its covariance kernel.**

The discussion is largely motivated by [Kanagawa et al. (2018)](https://arxiv.org/abs/1807.02582), together with the classical work of Aronszajn (1950).

## 1. What are Gaussian Processes (GPs)?

Suppose we are interested in an unknown function $f:\mathcal X\rightarrow\mathbb R$. We may know its values at a few locations, but we would like to make predictions at locations where the function has not been observed.

Rather than assuming that $f$ belongs to a particular parametric family, we could place a probability distribution over functions. This is the main idea behind Gaussian processes.

A Gaussian process is a collection of random variables $\{f(\mathbf x):\mathbf x\in\mathcal X\}$ such that, for any finite collection of input locations $\mathbf x_1,\ldots,\mathbf x_n$, the random vector

$$
\mathbf f=\begin{pmatrix}f(\mathbf x_1)\\\vdots\\f(\mathbf x_n)\end{pmatrix}
$$

has a multivariate Gaussian distribution. We write

$$
f\sim\mathcal{GP}(m,K),
$$

where $m(\mathbf x)=\mathbb E[f(\mathbf x)]$ is the mean function, and

$$
K(\mathbf x,\mathbf x')=\operatorname{Cov}(f(\mathbf x),f(\mathbf x'))
$$

is the covariance kernel.

The mean function describes the expected behavior of the process, while the covariance kernel describes the relationship between function values at different locations.

For example, a commonly used kernel is the squared exponential kernel,

$$
K(x,x')=\tau^2\exp\left(-\frac{(x-x')^2}{2\ell^2}\right),
$$

where $\tau^2$ controls the marginal variance and $\ell$ controls the correlation length. When two input locations are close, the covariance between their corresponding function values is large. As the distance between the locations increases, the covariance decreases.

This structure allows us to learn about an unknown function from a relatively small number of observations.

### Why is the kernel important?

The covariance kernel is more than a device for measuring correlations. It also determines important properties of the Gaussian process, including the regularity of its sample paths. For instance, the squared exponential kernel produces processes with very smooth sample paths, whereas Matérn kernels allow us to control smoothness through a parameter $\nu$.

However, not every function $K$ can serve as a covariance kernel. For any finite collection of points $\mathbf x_1,\ldots,\mathbf x_n$ and coefficients $a_1,\ldots,a_n$, we require

$$
\sum_{i=1}^n\sum_{j=1}^n a_i a_j K(\mathbf x_i,\mathbf x_j)\geq 0.
$$

In other words, the matrix $\mathbf K=[K(\mathbf x_i,\mathbf x_j)]_{i,j=1}^n$ must be symmetric and positive semidefinite. This condition ensures that $\mathbf K$ is a valid covariance matrix.

Interestingly, this same condition plays a fundamental role in the construction of reproducing kernel Hilbert spaces. That is our first connection.

## 2. What are Reproducing Kernel Hilbert Spaces (RKHSs)?

Before defining an RKHS, it is helpful to recall the idea of a Hilbert space. A Hilbert space is a complete inner product space. The inner product allows us to measure lengths, angles, and distances between its elements.

In the familiar Euclidean space $\mathbb R^n$, the inner product is

$$
\langle\mathbf u,\mathbf v\rangle=\sum_{i=1}^n u_i v_i.
$$

The corresponding norm is $\|\mathbf u\|=\sqrt{\langle\mathbf u,\mathbf u\rangle}$.

Now imagine extending these geometric ideas from finite-dimensional vectors to functions. Instead of measuring the length of a vector, we want to measure the size or complexity of a function. Similarly, instead of computing angles between vectors, we want to describe relationships between functions.

An RKHS provides a mathematical framework for doing exactly this.

Let $\mathcal H_K$ be a Hilbert space of real-valued functions defined on $\mathcal X$. We call $\mathcal H_K$ a reproducing kernel Hilbert space if there exists a kernel $K$ satisfying the following properties. First, for every $\mathbf x\in\mathcal X$, $K(\cdot,\mathbf x)\in\mathcal H_K$. Second, for any $h\in\mathcal H_K$,

$$
\boxed{h(\mathbf x)=\langle h,K(\cdot,\mathbf x)\rangle_{\mathcal H_K}.}
$$

This is known as the **reproducing property**. The reproducing property says something rather remarkable: we can evaluate a function at any point by computing an inner product in a Hilbert space.

To see another interesting consequence, take $h(\cdot)=K(\cdot,\mathbf x')$. Then

$$
\boxed{K(\mathbf x,\mathbf x')=\langle K(\cdot,\mathbf x'),K(\cdot,\mathbf x)\rangle_{\mathcal H_K}.}
$$

Thus, the kernel itself can be interpreted as an inner product between two functions. This gives us a geometric interpretation of the kernel. It measures how closely the functions $K(\cdot,\mathbf x)$ and $K(\cdot,\mathbf x')$ are related in the Hilbert space.

### How do we construct the RKHS?

Suppose $K$ is a symmetric, positive semidefinite kernel. We begin with finite linear combinations of kernel sections:

$$
h(\cdot)=\sum_{i=1}^n a_i K(\cdot,\mathbf x_i).
$$

Consider another function $g(\cdot)=\sum_{j=1}^m b_jK(\cdot,\mathbf x_j')$. We define their inner product by

$$
\langle h,g\rangle_{\mathcal H_K}=\sum_{i=1}^n\sum_{j=1}^m a_i b_j K(\mathbf x_i,\mathbf x_j').
$$

The positive semidefiniteness of $K$ ensures that this construction gives a nonnegative squared norm. After identifying elements of zero norm and taking the appropriate completion, we obtain the RKHS $\mathcal H_K$.

Consequently, the kernel determines both the functions we can represent in the space and the geometry of that space. This observation leads us to an important result, which we will return to shortly: the Moore–Aronszajn theorem.

## 3. Equivalence Between a Gaussian Hilbert Space and a Reproducing Kernel Hilbert Space

We have seen that Gaussian processes and RKHSs use the same kind of mathematical object: a positive semidefinite kernel. But sharing a kernel does not, by itself, explain why the two frameworks are so closely connected.

To understand the deeper relationship, we introduce another space called the **Gaussian Hilbert space (GHS)**.

### 3.1 Constructing the Gaussian Hilbert space

Consider a centered Gaussian process $f\sim\mathcal{GP}(0,K)$. For simplicity, we assume that the process has mean zero. The same construction can be applied to a nonzero-mean process after subtracting its mean.

Let $(\Omega,\mathcal F,\mathbb P)$ denote the underlying probability space. Each $f(\mathbf x)$ is a random variable belonging to $L^2(\Omega,\mathbb P)$, the space of square-integrable random variables. We construct the Gaussian Hilbert space as

$$
\mathcal H_G=\overline{\operatorname{span}\{f(\mathbf x):\mathbf x\in\mathcal X\}}^{L^2(\mathbb P)}.
$$

In simpler terms, we begin with finite linear combinations of the Gaussian random variables, $Z=\sum_{i=1}^n a_i f(\mathbf x_i)$, and then take the closure under the $L^2$ norm. The inner product in this space is

$$
\langle Z_1,Z_2\rangle_{\mathcal H_G}=\mathbb E[Z_1Z_2].
$$

Since the process is centered,

$$
\langle f(\mathbf x),f(\mathbf x')\rangle_{\mathcal H_G}=K(\mathbf x,\mathbf x').
$$

Compare this with the reproducing property derived earlier:

$$
\langle K(\cdot,\mathbf x),K(\cdot,\mathbf x')\rangle_{\mathcal H_K}=K(\mathbf x,\mathbf x').
$$

The two expressions are identical. On the Gaussian process side, $K$ is the covariance between random variables. On the RKHS side, $K$ is the inner product between kernel sections.

This suggests that there may be a way of moving between these two spaces without changing their inner product structure. And indeed, there is.

### 3.2 Establishing the equivalence

Let $Z\in\mathcal H_G$. Define the function $h_Z(\mathbf x)=\mathbb E[Zf(\mathbf x)]$. This function describes the covariance between the random variable $Z$ and the process evaluated at $\mathbf x$.

To see how the mapping works, suppose $Z=\sum_{i=1}^n a_i f(\mathbf x_i)$. Then

$$
\begin{aligned}
h_Z(\mathbf x)&=\mathbb E\left[\left(\sum_{i=1}^n a_i f(\mathbf x_i)\right)f(\mathbf x)\right]\\
&=\sum_{i=1}^n a_i\mathbb E[f(\mathbf x_i)f(\mathbf x)]\\
&=\sum_{i=1}^n a_i K(\mathbf x_i,\mathbf x).
\end{aligned}
$$

Notice that this is exactly the form of the functions used to construct the RKHS. Therefore, the mapping $T:\mathcal H_G\longrightarrow\mathcal H_K$ defined by

$$
\boxed{(TZ)(\mathbf x)=\mathbb E[Zf(\mathbf x)]}
$$

takes Gaussian random variables in $\mathcal H_G$ to deterministic functions in $\mathcal H_K$.

Now consider two random variables

$$
Z_1=\sum_{i=1}^n a_i f(\mathbf x_i),\qquad Z_2=\sum_{j=1}^m b_j f(\mathbf x_j').
$$

Their inner product in the Gaussian Hilbert space is

$$
\begin{aligned}
\langle Z_1,Z_2\rangle_{\mathcal H_G}&=\mathbb E[Z_1Z_2]\\
&=\sum_{i=1}^n\sum_{j=1}^m a_i b_j K(\mathbf x_i,\mathbf x_j').
\end{aligned}
$$

On the other hand, their corresponding RKHS functions satisfy

$$
\begin{aligned}
\langle TZ_1,TZ_2\rangle_{\mathcal H_K}&=\left\langle\sum_i a_i K(\cdot,\mathbf x_i),\sum_j b_j K(\cdot,\mathbf x_j')\right\rangle_{\mathcal H_K}\\
&=\sum_{i=1}^n\sum_{j=1}^m a_i b_j K(\mathbf x_i,\mathbf x_j').
\end{aligned}
$$

Consequently,

$$
\boxed{\langle Z_1,Z_2\rangle_{\mathcal H_G}=\langle TZ_1,TZ_2\rangle_{\mathcal H_K}.}
$$

Taking $Z_1=Z_2=Z$, we obtain

$$
\boxed{\|Z\|_{\mathcal H_G}=\|TZ\|_{\mathcal H_K}.}
$$

The mapping preserves both inner products and norms. By extending it to the completed spaces, we obtain an isometric isomorphism between $\mathcal H_G$ and $\mathcal H_K$.

This is the fundamental equivalence. It means that although the two spaces contain different types of objects, their Hilbert space structures are mathematically identical. The Gaussian Hilbert space contains random variables, whereas the RKHS contains deterministic functions. The covariance structure of the random variables is precisely the inner product structure of the corresponding functions.

I find this a particularly useful way of understanding the relationship between Gaussian processes and reproducing kernels. Instead of treating them as two independent mathematical constructions, we can think of them as two representations of the same underlying geometry.

## 4. The Moore–Aronszajn Theorem

The connection becomes even more interesting when we consider how reproducing kernel Hilbert spaces are constructed.

The Moore–Aronszajn theorem establishes a fundamental correspondence between positive semidefinite kernels and reproducing kernel Hilbert spaces.

**Moore–Aronszajn Theorem.** Let $\mathcal X$ be a nonempty set and let $K:\mathcal X\times\mathcal X\rightarrow\mathbb R$ be a symmetric, positive semidefinite kernel. Then there exists a unique reproducing kernel Hilbert space $\mathcal H_K$ having $K$ as its reproducing kernel.

The uniqueness here refers to the Hilbert space of functions together with its specified inner product.

Why is this important? Recall that, for a Gaussian process, the covariance kernel must be positive semidefinite. The Moore–Aronszajn theorem tells us that every such kernel also determines a unique RKHS. Conversely, every RKHS has a reproducing kernel that is positive semidefinite and can therefore serve as the covariance kernel of a centered Gaussian process.

Thus, we have the following correspondence:

$$
\boxed{\begin{gathered}\text{Positive semidefinite kernel }K\\\updownarrow\\\text{Reproducing kernel Hilbert space }\mathcal H_K\end{gathered}}
$$

The same kernel can also be used to construct a Gaussian process $f\sim\mathcal{GP}(0,K)$, whose Gaussian Hilbert space is isometrically isomorphic to $\mathcal H_K$.

This does not mean that a Gaussian process and an RKHS are the same object. Rather, it shows that the covariance kernel provides the mathematical bridge between the probabilistic and geometric formulations.

For a more complete treatment of the theorem, see [Aronszajn (1950)](https://doi.org/10.1090/S0002-9947-1950-0051437-7).

## 5. Does a Gaussian Process Sample Belong to Its RKHS?

At this point, we might be tempted to conclude that because a Gaussian process has an associated RKHS, every function generated by the Gaussian process must belong to that RKHS.

Surprisingly, this is generally not true. In fact, if the RKHS associated with a centered Gaussian process is infinite-dimensional, then a sample path of the process belongs to that RKHS with probability zero.

### An example using Brownian motion

Let $B(t)$, $t\in[0,1]$, denote standard Brownian motion. We know that $B(0)=0$, $\mathbb E[B(t)]=0$, and its covariance kernel is

$$
K(s,t)=\min(s,t).
$$

The RKHS associated with this covariance kernel is the Cameron–Martin space,

$$
\mathcal H_K=\left\{h:[0,1]\rightarrow\mathbb R:h(t)=\int_0^t a(u)\,du,\ a\in L^2[0,1]\right\}.
$$

Its norm is

$$
\|h\|_{\mathcal H_K}^2=\int_0^1 |h'(t)|^2\,dt,
$$

where $h'$ denotes the derivative defined almost everywhere.

Every function in this RKHS is absolutely continuous and has a square-integrable derivative. However, Brownian motion has sample paths that are almost surely nowhere differentiable. Therefore,

$$
\boxed{\mathbb P(B\in\mathcal H_K)=0.}
$$

This may appear contradictory at first. How can a Gaussian process have an associated RKHS while almost none of its sample paths belong to that space?

The distinction is that the RKHS describes a deterministic function space associated with the covariance structure of the process. It is not necessarily the space in which the process sample paths live.

For example, taking $Z=B(1)$ in our earlier mapping gives

$$
h_Z(t)=\mathbb E[B(1)B(t)]=t.
$$

The function $h_Z(t)=t$ belongs to the Cameron–Martin space, and

$$
\|h_Z\|_{\mathcal H_K}^2=\int_0^1 1^2\,dt=1.
$$

Meanwhile, $\mathbb E[Z^2]=\operatorname{Var}(B(1))=1$. The norms agree, exactly as our isometric mapping predicts. Yet the full Brownian sample path does not belong to that RKHS almost surely.

This example illustrates the distinction between a Gaussian process, its Gaussian Hilbert space, and the associated RKHS.

For an extensive discussion of the relationship between Gaussian priors, RKHSs, and their sample paths, see [van der Vaart and van Zanten (2008)](https://arxiv.org/abs/0805.3252).

## 6. Why Do These Connections Matter in Statistical Modeling?

Beyond the mathematical elegance of the equivalence, these connections have important consequences for statistical inference. A particularly useful example is the relationship between Gaussian process regression and kernel ridge regression.

Suppose we observe

$$
y_i=f(\mathbf x_i)+\varepsilon_i,\qquad i=1,\ldots,n,
$$

where $\varepsilon_i\overset{\mathrm{iid}}{\sim}N(0,\sigma^2)$, independently of the zero-mean Gaussian process prior $f\sim\mathcal{GP}(0,K)$.

Let $\mathbf K_n=[K(\mathbf x_i,\mathbf x_j)]_{i,j=1}^n$ and

$$
\mathbf k(\mathbf x)=\begin{pmatrix}K(\mathbf x,\mathbf x_1)\\\vdots\\K(\mathbf x,\mathbf x_n)\end{pmatrix}.
$$

The Gaussian process posterior mean is

$$
\boxed{m_n(\mathbf x)=\mathbf k(\mathbf x)^\top(\mathbf K_n+\sigma^2\mathbf I_n)^{-1}\mathbf y.}
$$

Now consider a different approach. Instead of placing a probability distribution over functions, suppose we estimate an unknown function directly by solving

$$
\widehat h=\underset{h\in\mathcal H_K}{\operatorname{argmin}}\left\{\sum_{i=1}^n(y_i-h(\mathbf x_i))^2+\sigma^2\|h\|_{\mathcal H_K}^2\right\}.
$$

The first term measures how closely the estimated function fits the observations, while the second penalizes its RKHS norm. The penalty discourages functions with large RKHS norms, allowing us to control the complexity of the estimator.

By the representer theorem, the minimizer has the form

$$
\widehat h(\mathbf x)=\sum_{i=1}^n\alpha_i K(\mathbf x,\mathbf x_i).
$$

A choice of coefficients solving the optimization problem, for $\sigma^2>0$, is

$$
\boldsymbol\alpha=(\mathbf K_n+\sigma^2\mathbf I_n)^{-1}\mathbf y.
$$

Hence,

$$
\boxed{\widehat h(\mathbf x)=m_n(\mathbf x).}
$$

The posterior mean of Gaussian process regression is exactly the solution to this RKHS regularization problem. This is one of the most useful consequences of the GP–RKHS connection.

In the first approach, we start with a probability distribution over functions and condition on the observations. In the second approach, we search for a function that balances data fitting with an RKHS complexity penalty. Although the interpretations are different, both approaches give the same estimate when the kernels and regularization parameters are matched.

If we write the covariance kernel as $K=\tau^2R$, then the corresponding regularization parameter relative to the correlation kernel $R$ is

$$
g=\frac{\sigma^2}{\tau^2}.
$$

This parameter controls the trade-off between fitting the observations and regularizing the function.

The correspondence between Bayesian estimation and regularization has a long history, including the classical work of [Kimeldorf and Wahba (1970)](https://doi.org/10.1214/aoms/1177697089).

There is, however, an important distinction to keep in mind: **the equivalence of the estimators does not make the two inferential frameworks identical.** Gaussian process regression also provides a posterior distribution, allowing us to quantify uncertainty under the assumed probability model. The RKHS optimization problem, by itself, produces a point estimator. Its geometry can be used to study approximation and worst-case prediction errors, but those errors have a different interpretation from Bayesian posterior uncertainty.

### A connection to computer model calibration

These ideas are especially useful in computer experiments and model calibration, where Gaussian processes are frequently used to emulate expensive computer models or represent discrepancies between computer simulations and physical observations.

In these settings, the covariance kernel determines how we model uncertainty about an unknown function. At the same time, its associated RKHS provides a geometric framework for studying function approximation and prediction errors.

For example, when we impose orthogonality conditions on a discrepancy function to distinguish it from changes induced by calibration parameters, we are introducing a geometric constraint on a function space.

Similarly, when deriving theoretical prediction error bounds for Gaussian process-based estimators, the RKHS norm often provides a natural measure of the regularity of the function being approximated.

These connections are useful because they allow results from approximation theory and functional analysis to inform the statistical properties of Gaussian process models.

This is one of the reasons I find RKHS methods interesting. They provide a different way of understanding what our Gaussian process models are doing, beyond simply fitting a mean function and calculating a predictive variance.

## 7. Final Thoughts

Gaussian processes and reproducing kernel Hilbert spaces are often introduced separately. One is usually presented as a probabilistic model for unknown functions, while the other appears in functional analysis, approximation theory, and regularization methods.

Yet their underlying mathematical structures are deeply connected. The covariance kernel of a Gaussian process is also the reproducing kernel of a unique RKHS. Furthermore, the Gaussian Hilbert space generated by the centered process is isometrically isomorphic to that RKHS.

This equivalence allows us to understand familiar statistical procedures, such as Gaussian process regression and kernel ridge regression, from two different perspectives.

It also reminds us of an important distinction: the RKHS associated with a Gaussian process does not generally contain the process's sample paths. Rather, it describes the geometry associated with its covariance structure.

For me, the most interesting aspect of this connection is how it brings probability theory, functional analysis, and statistical inference together. A single kernel can describe covariance between random variables, inner products between functions, and the regularization properties of a statistical estimator.

Understanding these relationships gives us more than another way to interpret Gaussian processes. It provides useful mathematical tools for studying their approximation, prediction, and uncertainty quantification properties.

And that is perhaps one of the beautiful things about mathematics: ideas that initially appear quite different often turn out to be closely connected once we understand the structures behind them.

---

## References

1. **Aronszajn, N. (1950).** Theory of Reproducing Kernels. *Transactions of the American Mathematical Society*, 68(3), 337–404. [Paper](https://doi.org/10.1090/S0002-9947-1950-0051437-7).
2. **Kanagawa, M., Hennig, P., Sejdinovic, D., & Sriperumbudur, B. K. (2018).** Gaussian Processes and Kernel Methods: A Review on Connections and Equivalences. [arXiv:1807.02582](https://arxiv.org/abs/1807.02582).
3. **Kimeldorf, G. S., & Wahba, G. (1970).** A Correspondence Between Bayesian Estimation on Stochastic Processes and Smoothing by Splines. *The Annals of Mathematical Statistics*, 41(2), 495–502. [Paper](https://doi.org/10.1214/aoms/1177697089).
4. **Rasmussen, C. E., & Williams, C. K. I. (2006).** *Gaussian Processes for Machine Learning*. MIT Press. [Online book](https://gaussianprocess.org/gpml/chapters/).
5. **van der Vaart, A. W., & van Zanten, J. H. (2008).** Reproducing Kernel Hilbert Spaces of Gaussian Priors. In *Pushing the Limits of Contemporary Statistics: Contributions in Honor of Jayanta K. Ghosh*, 200–222. [arXiv:0805.3252](https://arxiv.org/abs/0805.3252).

