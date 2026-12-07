/* Skin quiz: steps, scoring and the matched result. Markup in sections/wsp-quiz.liquid. */
(function () {
  var AREA_LABEL = {
    forehead: 'forehead lines', brows: 'frown lines', eyes: "crow's feet", smile: 'smile lines',
    lips: 'lip lines', chest: 'neck and chest creases', hands: 'hand lines'
  };

  // Which result block to show, from the areas picked.
  function pick(a) {
    var face = ['forehead', 'eyes', 'smile'].filter(function (k) { return a[k]; }).length;
    if (a.brows && !a.forehead) face += 1;
    if (a.chest && face >= 1) return 'fnc';
    if (face >= 2) return 'face';
    if (a.forehead || a.brows) return 'forehead';
    if (a.eyes) return 'eyes';
    if (a.smile) return 'smile';
    if (a.chest) return 'chest';
    if (a.lips) return 'lips';
    return 'hands';
  }

  // One add-on at most: an area they picked that the match doesn't cover, else the chest pad for side/stomach sleepers.
  function extra(main, a, sleep) {
    var covers = {
      face: ['forehead', 'brows', 'eyes', 'smile'],
      fnc: ['forehead', 'brows', 'eyes', 'smile', 'chest'],
      forehead: ['forehead', 'brows'], eyes: ['eyes'], smile: ['smile'],
      chest: ['chest'], lips: ['lips'], hands: ['hands']
    }[main];
    var order = ['lips', 'hands', 'eyes', 'smile', 'chest'];
    for (var i = 0; i < order.length; i++) {
      var k = order[i];
      if (a[k] && covers.indexOf(k) === -1) return { key: k, why: 'For your ' + AREA_LABEL[k] + ', which this set doesn’t cover.' };
    }
    if ((sleep === 'side' || sleep === 'stomach') && main !== 'fnc' && main !== 'chest') {
      return { key: 'chest', why: 'Side and stomach sleepers often wake up with chest creases too.' };
    }
    return null;
  }

  function list(arr) {
    if (arr.length < 2) return arr.join('');
    return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
  }

  function reasons(ans) {
    var out = [];
    var sleep = {
      side: 'You sleep on your side, so your skin spends hours pressed and folded against the pillow. The patches hold it flat so those creases don’t get pressed in all night.',
      stomach: 'You sleep on your stomach, so your face is pressed into the pillow for hours. The patches hold your skin flat so creases don’t get pressed in all night.',
      back: 'You sleep on your back, so the patches stay put and can focus on the lines you make during the day.',
      mix: 'You change positions at night, so the patches are soft silicone that stays on as you move.'
    }[ans.sleep];
    var when = {
      morning: 'Lines that look worst in the morning are often sleep creases, and overnight wear is exactly when these patches work.',
      expression: 'Expression lines form where skin folds again and again. A few hours a night held smooth gives it a break from folding.',
      allday: 'Lines that stay all day need consistency: wear them most nights and give it a few weeks.',
      unsure: 'Not sure what’s causing them? Wear them overnight and see how your skin looks each morning.'
    }[ans.when];
    var tried = {
      creams: 'Keep your creams for the morning. At night the patches go on clean, dry skin, hold it still and seal in moisture.',
      injections: 'No needles and nothing injected: just soft silicone you take off in the morning.',
      tape: 'Unlike tape, they’re soft silicone that peels off gently, and you reuse the same set night after night.',
      nothing: 'An easy first step: no needles, no actives, about 30 seconds before bed.'
    }[ans.tried];
    var goal = {
      mornings: 'Built for your goal: you put them on at night and see the difference in the mirror each morning.',
      noneedles: 'Built for your goal: everything happens at home while you sleep, no appointments.',
      simple: 'Built for your goal: on at night, off in the morning, rinse and reuse.',
      budget: 'Built for your goal: one reusable set lasts for weeks of nights, for less than one treatment visit.'
    }[ans.goal];
    [when, sleep, tried, goal].forEach(function (t) { if (t) out.push(t); });
    return out.slice(0, 3);
  }

  function track(name, data) {
    try { if (window.Shopify && Shopify.analytics && Shopify.analytics.publish) Shopify.analytics.publish(name, data); } catch (e) {}
  }

  function init(root) {
    var steps = Array.prototype.slice.call(root.querySelectorAll('[data-step]'));
    var questions = steps.filter(function (s) { return ['intro', 'wait', 'result'].indexOf(s.dataset.step) === -1; });
    var top = root.querySelector('[data-quiz-top]');
    var bar = root.querySelector('[data-quiz-bar]');
    var count = root.querySelector('[data-quiz-count]');
    var ans = {};
    var history = [];

    function show(name) {
      steps.forEach(function (s) { s.classList.toggle('is-on', s.dataset.step === name); });
      var qi = questions.findIndex(function (q) { return q.dataset.step === name; });
      top.hidden = qi === -1;
      if (qi > -1) {
        bar.style.width = ((qi + 1) / questions.length * 100) + '%';
        count.textContent = (qi + 1) + ' / ' + questions.length;
      }
      var y = root.getBoundingClientRect().top + window.scrollY - 80;
      if (window.scrollY > y) window.scrollTo({ top: y, behavior: 'smooth' });
    }

    function go(name) { history.push(current()); show(name); }
    function current() { var s = root.querySelector('[data-step].is-on'); return s ? s.dataset.step : 'intro'; }
    function nextAfter(step) {
      var i = questions.indexOf(step);
      return i < questions.length - 1 ? questions[i + 1].dataset.step : null;
    }

    function finish() {
      go('wait');
      setTimeout(function () { result(); }, 1100);
    }

    function result() {
      var a = {};
      (ans.areas || []).forEach(function (k) { a[k] = true; });
      var key = pick(a);
      var matches = root.querySelectorAll('[data-match]');
      var card = root.querySelector('[data-match="' + key + '"]') || matches[0];
      if (!card) return;
      matches.forEach(function (m) { m.hidden = m !== card; });

      root.querySelector('[data-quiz-title]').textContent = card.dataset.name;
      var picked = (ans.areas || []).map(function (k) { return AREA_LABEL[k]; });
      root.querySelector('[data-quiz-for]').textContent = 'For your ' + list(picked) + '.';

      var why = root.querySelector('[data-quiz-why]');
      why.innerHTML = '';
      reasons(ans).forEach(function (t) {
        var li = document.createElement('li');
        li.textContent = t;
        why.appendChild(li);
      });

      var link = card.querySelector('a').getAttribute('href');
      root.querySelector('[data-quiz-cta]').setAttribute('href', link);

      var box = root.querySelector('[data-quiz-extra]');
      var ex = extra(key, a, ans.sleep);
      var exCard = ex && root.querySelector('[data-match="' + ex.key + '"]');
      box.hidden = !exCard;
      if (exCard) {
        root.querySelector('[data-quiz-extra-link]').setAttribute('href', exCard.querySelector('a').getAttribute('href'));
        root.querySelector('[data-quiz-extra-name]').textContent = exCard.dataset.name;
        root.querySelector('[data-quiz-extra-why]').textContent = ex.why;
        var img = exCard.querySelector('img');
        root.querySelector('[data-quiz-extra-img]').innerHTML = img ? '<img src="' + (img.currentSrc || img.src) + '" alt="" loading="lazy">' : '';
      }

      history.push('wait');
      show('result');
      var r = root.querySelector('[data-step="result"]');
      if (r.focus) r.focus({ preventScroll: true });
      track('skin_quiz_completed', { match: key, areas: ans.areas, when: ans.when, sleep: ans.sleep, tried: ans.tried, goal: ans.goal });
    }

    root.querySelector('[data-quiz-start]').addEventListener('click', function () {
      track('skin_quiz_started', {});
      go(questions[0].dataset.step);
    });

    questions.forEach(function (step) {
      var multi = step.hasAttribute('data-multi');
      var opts = step.querySelectorAll('.wsp-quiz__opt');
      var next = step.querySelector('[data-quiz-next]');
      opts.forEach(function (o) {
        o.addEventListener('click', function () {
          var name = step.dataset.step;
          if (multi) {
            var on = o.getAttribute('aria-pressed') !== 'true';
            o.setAttribute('aria-pressed', on ? 'true' : 'false');
            ans[name] = Array.prototype.filter.call(opts, function (x) { return x.getAttribute('aria-pressed') === 'true'; })
              .map(function (x) { return x.dataset.value; });
            next.disabled = ans[name].length === 0;
            return;
          }
          opts.forEach(function (x) { x.classList.toggle('is-picked', x === o); });
          ans[name] = o.dataset.value;
          setTimeout(function () {
            var n = nextAfter(step);
            if (n) go(n); else finish();
          }, 220);
        });
      });
      if (next) next.addEventListener('click', function () {
        var n = nextAfter(step);
        if (n) go(n); else finish();
      });
    });

    root.querySelector('[data-quiz-back]').addEventListener('click', function () {
      var prev = history.pop();
      while (prev === 'wait') prev = history.pop();
      show(prev || 'intro');
    });

    root.querySelector('[data-quiz-retake]').addEventListener('click', function () {
      ans = {};
      history = [];
      root.querySelectorAll('.wsp-quiz__opt').forEach(function (o) {
        o.classList.remove('is-picked');
        if (o.hasAttribute('aria-pressed')) o.setAttribute('aria-pressed', 'false');
      });
      root.querySelectorAll('[data-quiz-next]').forEach(function (b) { b.disabled = true; });
      show(questions[0].dataset.step);
    });
  }

  function boot(scope) { (scope || document).querySelectorAll('[data-quiz]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { boot(); });
  else boot();
  document.addEventListener('shopify:section:load', function (e) { boot(e.target); });
})();
