---
layout: single
title: "News"
permalink: /news/
author_profile: true
---
{% comment %}
  All news items, grouped by year, newest first. The items live in
  _data/news.yml, the same list the About page shows the latest few from.
  Styles are shared with the About page (assets/css/home.css).
{% endcomment %}
<link rel="stylesheet" href="{{ '/assets/css/home.css' | relative_url }}?v={{ site.time | date: '%s' }}">
<div class="home home--news">
{%- assign years = site.data.news | group_by: "year" -%}
{%- for year in years %}
<section aria-labelledby="news-{{ year.name }}">
<h2 id="news-{{ year.name }}">{{ year.name }}</h2>
<ul class="home__news">
{% for item in year.items %}<li><time>{{ item.date }}</time><div class="home__news-text">{{ item.text }}</div></li>
{% endfor %}</ul>
</section>
{%- endfor %}
<p><a class="home__all-news" href="{{ '/' | relative_url }}"><span aria-hidden="true">←</span> Back to home</a></p>
</div>
