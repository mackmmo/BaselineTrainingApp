export const dashboardSections={next:'Next Session',upcoming:'Upcoming sessions',progress:'In progress',summary:'Period summary',goal:'Training goal',prs:'All-time force PRs',history:'Session history'};
export const defaultDashboard={period:'28days',start:null,end:null,order:Object.keys(dashboardSections),visible:Object.keys(dashboardSections)};
export function dashboardRange(settings,today){
 const date=new Date(today+'T12:00:00Z');
 if(settings.period==='all')return {start:null,end:today,label:'All dates through '+today};
 if(settings.period==='custom')return {start:settings.start,end:settings.end,label:`${settings.start} – ${settings.end}`};
 if(settings.period==='week')date.setUTCDate(date.getUTCDate()-((date.getUTCDay()+6)%7));
 if(settings.period==='month')date.setUTCDate(1);
 if(settings.period==='28days')date.setUTCDate(date.getUTCDate()-27);
 const start=date.toISOString().slice(0,10);
 return {start,end:today,label:`${start} – ${today}`};
}
export function periodSessions(sessions,range){return sessions.filter(s=>s.status==='completed'&&(!range.start||s.date>=range.start)&&s.date<=range.end);}
