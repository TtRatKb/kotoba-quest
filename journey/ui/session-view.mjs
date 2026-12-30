/* Single session host; future placement and unit content mounts in the same slot. */
import {h,button,link} from './dom.mjs';
export function sessionHost({session,t,onPause,onResume,onEnd,confirmEnd,onCancelEnd,renderContent}){
 if(!session)return h('section',{class:'panel'},h('h2',{},t('sessionNone')),link(t('readiness'),'#placement',{class:'button primary'}));
 const paused=session.status==='paused';
 const content=renderContent?.(session)??h('div',{class:'state-panel'},h('h2',{},t('sessionUnavailable')),h('p',{},t('sessionHint')));
 return h('section',{class:'session-host panel','aria-labelledby':'session-kind'},
  h('header',{class:'session-header'},h('div',{},h('p',{class:'eyebrow'},t('placement')),h('h2',{id:'session-kind'},t(session.variant)),h('p',{class:'muted'},t(session.variant+'Range'))),h('span',{class:'status'},t(paused?'sessionPaused':'sessionPrepared'))),
  h('div',{id:'session-content','aria-live':'polite'},content),
  h('dl',{class:'meta'},h('dt',{},t('sessionId')),h('dd',{class:'mono'},session.sessionId)),
  confirmEnd?h('div',{class:'confirmation',role:'group','aria-label':t('endQuestion')},
    h('p',{},t('endQuestion')),h('div',{class:'actions'},button(t('endConfirm'),onEnd,{class:'danger',id:'confirm-end'}),button(t('cancel'),onCancelEnd,{class:'secondary',id:'cancel-end'}))):
   h('div',{class:'actions'},button(t(paused?'continue':'pause'),paused?onResume:onPause,{class:'secondary',id:'toggle-session'}),link(t('backHome'),'#home',{class:'button secondary'}),button(t('end'),onEnd,{class:'text-button',id:'end-session'}))
 );
}
