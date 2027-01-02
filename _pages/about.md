---
permalink: /
layout: home
title: "About me"
author_profile: false
redirect_from:
  - /about/
  - /about.html
# Text for the blue profile band at the top of the page (see _layouts/home.html).
# Location, email and profile links come from `author:` in _config.yml.
# Number of news items shown here; the rest are on /news/ (all items live in _data/news.yml).
news_count: 7
hero:
  photo:    # file in /images; leave out to use author.avatar
  badge: "On the 2026–27 job market"
  role: "Doctoral Candidate · Statistics & Probability, Michigan State University"
  tagline: "I develop methods for statistical learning, adaptive experimental design and uncertainty quantification for complex systems."
  cv: "/files/Boahenan_CV.pdf"
---
<div class="home__columns">
<div class="home__primary">
<section aria-labelledby="about-heading">
<h2 id="about-heading">About Me</h2>
<blockquote class="home__quote">“We are a sum total of what we have learned from all who have taught us, both great and small.”<cite>Dr. Myles Munroe</cite></blockquote>
<p>Hi! I'm Andrews Boahen, a Doctoral Candidate in the <a href="https://stt.natsci.msu.edu">Department of Statistics &amp; Probability</a> at Michigan State University, where I also earned my M.S. in Statistics. Under the mentorship of <a href="https://chihli.github.io">Prof. Chih-Li Sung</a>, I develop methods for <strong>statistical learning, adaptive experimental design and uncertainty quantification for complex systems.</strong></p>
<p>Before coming to MSU, I earned a first-class B.Sc. in Actuarial Science from the <a href="https://www.ug.edu.gh/statistics/home">Department of Statistics &amp; Actuarial Science</a> at the <a href="https://www.ug.edu.gh">University of Ghana</a> and an M.S. in Mathematical Sciences with distinction from the African Institute for Mathematical Sciences (<a href="https://aims.edu.gh">AIMS-Ghana</a>), where I worked on large-deviation and extreme-value theory under the supervision of <a href="https://www.ug.edu.gh/statistics/people/prof-kwabena-doku-amponsah">Prof. Kwabena Doku-Amponsah</a>.</p>
<p>I am on the <strong>2026–2027 academic job market</strong>, primarily seeking <strong>postdoctoral research opportunities</strong> in statistical learning, uncertainty quantification, scientific machine learning, and computational statistics. My interests center on developing novel statistical methods for complex scientific systems, particularly through surrogate modeling, computer model calibration, Bayesian inference, active learning, and the integration of multiple data sources.</p>
</section>
<section aria-labelledby="interests-heading">
<h2 id="interests-heading">Research interests</h2>
<div class="home__cards">
<div class="home__card"><h3>Surrogate Modeling &amp; Uncertainty Quantification</h3><p>Gaussian and deep Gaussian process surrogates that quantify uncertainty in the predictions of expensive simulators.</p></div>
<div class="home__card"><h3>Computer Experiments & Calibration</h3><p>Estimating simulator parameters from physical data while accounting for model discrepancy.</p></div>
<div class="home__card"><h3>Active Learning &amp; Experimental Design</h3><p>Choosing the next simulation or experiment when data are expensive to collect.</p></div>
</div>
</section>
<section aria-labelledby="education-heading">
<h2 id="education-heading">Education</h2>
<ol class="home__timeline">
<li><span class="home__tl-year">2019</span><h3>B.Sc., Actuarial Science</h3><p>University of Ghana</p></li>
<li><span class="home__tl-year">2021</span><h3>M.Sc., Mathematical Sciences</h3><p>AIMS-Ghana</p></li>
<li><span class="home__tl-year">2026</span><h3>M.S., Statistics</h3><p>Michigan State University</p></li>
<li class="is-current"><span class="home__tl-year">2027</span><h3>Ph.D., Statistics</h3><p>Michigan State University</p></li>
</ol>
</section>
</div>
<aside class="home__aside" aria-labelledby="news-heading">
<h2 id="news-heading">Latest News</h2>
<ul class="home__news home__news--clamp">
{% for item in site.data.news limit: page.news_count %}<li><time>{{ item.date }}</time><div class="home__news-text">{{ item.text }}</div></li>
{% endfor %}</ul>
<a class="home__all-news" href="{{ '/news/' | relative_url }}">View all news <span aria-hidden="true">→</span></a>
</aside>
</div>
