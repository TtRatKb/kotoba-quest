import {trainingProfiles,snapshotDue} from './daily-experience.mjs';

export function dailyExperienceHome({state,day,now,streak,safe}){
  const due=snapshotDue(state.save,state.source?.learned||[],now);
  const paused=state.pausedTraining;
  const rows=due.rows;
  const date=new Intl.DateTimeFormat('en',{weekday:'long',month:'long',day:'numeric'}).format(new Date(now));
  return `<section class="panel k2-hero">
    <div><p class="k2-date">${safe(date)}</p><h1>Today's Training</h1><p>Make a little room for Japanese today.</p></div>
    <div class="k2-hanko" aria-hidden="true">学</div>
    <p class="k2-status">${streak.doneToday?'Today’s classic quest completed on this page.':'Choose your pace. No required streak or countdown.'}</p>
  </section>
  <section class="panel k2-plan" aria-labelledby="k2-plan-title">
    <h2 id="k2-plan-title">Choose your session</h2>
    ${paused?`<div class="k2-resume"><strong>Session paused</strong><p>${safe(trainingProfiles[paused.session.profile].label)} · ${paused.index+1} of ${paused.session.tasks.length} prompts · this page only</p><button class="button" type="button" data-k2-resume>Resume training</button><button class="button ghost" type="button" data-k2-discard>End paused session</button></div>`:
    `<div class="k2-profiles" role="group" aria-label="Training duration">${Object.entries(trainingProfiles).map(([id,p])=>`<button type="button" class="k2-profile" data-k2-profile="${id}" aria-pressed="${state.trainingProfile===id}"><strong>${p.label}</strong><span>${p.minutes}</span><small>Up to ${p.limit} prompts</small></button>`).join('')}</div>
    <label class="k2-comeback"><input type="checkbox" data-k2-comeback ${state.comeback?'checked':''}><span><strong>Comeback mode</strong><small>Prioritise familiar due words, reduce new material. No reset.</small></span></label>
    <button class="button" type="button" data-k2-start>Start ${safe(trainingProfiles[state.trainingProfile].label)}</button>
    <p class="small muted">Approximate time guides, not timers. Pause, skip or end whenever you like. This training is read-only and uncredited.</p>`}
    ${due.known?`<details class="k2-queue" ${state.queueOpen?'open':''}><summary>Review snapshot · ${rows.length} identifiable due words</summary>
      <p class="small muted">Local snapshot only; not a live Cloud queue. ${due.matched.length} exact usable matches. ${due.unknown} active or ambiguous records have unverified timing/identity. Practice does not clear due dates.</p>
      ${rows.length?`<ul class="k2-due-list">${rows.map(r=>`<li><strong lang="ja">${safe(r.word)}</strong> <span lang="ja">${safe(r.reading)}</span><small>${safe(r.source)} · ${r.matched?'eligible for practice':'not matched to practice card'}</small></li>`).join('')}</ul>`:'<p>No identifiable due words in this snapshot.</p>'}
      <a href="${safe(state.mainApp)}">Open the existing review queue</a></details>`:'<p class="note">Review snapshot unavailable. Independent editorial practice is still available; no review count is assumed.</p>'}
  </section>
  <section class="k2-links" aria-label="Explore Kotoba Quest">
    <a class="k2-link" href="./japanese-mastery.html"><strong>Japanese Mastery</strong><span>Skill evidence &amp; real-world challenges</span></a>
    <a class="k2-link" href="./conversation-studio.html"><strong>Conversation Studio</strong><span>Listening, shadowing &amp; ChatGPT quests</span></a>
    <a class="k2-link" href="./language-lab-conversation.html"><strong>Conversation challenge</strong><span>Mini conversations &amp; transfer</span></a>
    <a class="k2-link" href="./dungeon-modes.html"><strong>Dungeon</strong><span>Choose your combat style</span></a>
    <a class="k2-link" href="./language-lab.html"><strong>Language Lab</strong><span>Expressions, listening &amp; context</span></a>
    <a class="k2-link" href="./voice-cards.html"><strong>Voice cards</strong><span>Speak or type</span></a>
  </section>
  <section class="panel k2-community"><h2>Messages &amp; social events</h2><p>Open the Hero Life side-story preview: private chats, group plans and optional outings. Your original story stays separate.</p><a href="./hero-life.html">Open Hero Life</a> · <a href="${safe(state.mainApp)}">Original story</a></section>
  <h2 class="k2-classic-heading">Classic practice</h2>`;
}
