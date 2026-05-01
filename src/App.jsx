import { useState, useRef, useEffect, useMemo, useCallback } from "react";

const dayNames = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const th = {textAlign:"left",padding:"4px 6px",color:"#888",fontWeight:500,fontSize:11,borderBottom:"1px solid #e5e5e5",whiteSpace:"nowrap"};
const td = {padding:"4px 6px",borderBottom:"1px solid #f0f0f0",verticalAlign:"top"};
const AM = "AM 20-40 min easy";

const legend = [
  ["Recovery","#EBF4FD","#1B3A5C"],
  ["Easy / AE","#BAD8F2","#0D2B4A"],
  ["Mid-week run","#6AABD6","#061A2E"],
  ["Long run","#2171A8","#EBF4FD"],
  ["Hill reps","#8CC9A0","#0D3520"],
  ["Fartlek","#6BBF82","#0D3520"],
  ["Tempo","#3E8E5C","#D8F0E0"],
  ["Speed maint.","#D8F0E0","#1A5230"],
  ["Intervals","#1F6B40","#D0EDDA"],
  ["Race","#222222","#ffffff"],
  ["Strength","#FDDEDE","#8B1A1A"],
  ["Yoga","#7B5EA7","#EDE8FB"],
  ["Recovery Tools","#EDE8FB","#3D2A8A"],
];

// Phase 1 mileage rules:
// Long = ~22.5% of target MPW | Mid-week = 15% | AE = mid - 1.25 | Rec = 3 mi fixed
// Tue + Fri + Sat absorb all remaining miles (warm-up/cool-down extended accordingly)
// Sat (Speed maint.) fixed at 4.5 mi. Tue and Fri split the rest evenly.
// Targets: 40→65 mi over 16 wks. Cutback wks (4,8,12,16) at ~72-75% of prior peak.
const phase1blocks = [
  { title:"Block 1 - Establish routine", rows:[
    {wk:1,days:[{pm:"AE 4.75 mi"},{pm:"Hills 6x300 form 6.0mi"},{pm:"Mid-week 6.75 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 20 min 5.5mi"},{pm:"Speed maint. 5.25mi"},{pm:"Long 8.75 mi"}], total:"40 mi"},
    {wk:2,days:[{pm:"AE 5.5 mi"},{pm:"2x(4x200) 3k 6.25mi"},{pm:"Mid-week 7.0 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 20 min 5.5mi"},{pm:"Speed maint. 5.75mi"},{pm:"Long 9.0 mi"}], total:"42 mi"},
    {wk:3,days:[{pm:"AE 6.0 mi"},{pm:"Hills 7x300 form 6.5mi"},{pm:"Mid-week 7.25 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 20 min 5.5mi"},{pm:"Speed maint. 6.25mi"},{pm:"Long 9.5 mi"}], total:"44 mi"},
    {wk:"4 cutback",cut:true,days:[{pm:"AE 4.25 mi"},{pm:"2x(3x200) 3k 5.75mi"},{pm:"Mid-week 5.5 mi"},{pm:"Rec 2 mi"},{pm:"AE 4.75 mi"},{pm:"Speed maint. 5.0mi"},{pm:"Long 7.75 mi"}], total:"35 mi"},
  ]},
  { title:"Block 2 - Build mileage", rows:[
    {wk:5,days:[{pm:"AE 6.0 mi"},{pm:"Hills 8x300 form 7.0mi"},{pm:"Mid-week 7.75 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 25 min 6.0mi"},{pm:"Speed maint. 6.25mi"},{pm:"Long 10.0 mi"}], total:"46 mi"},
    {wk:6,days:[{pm:"AE 6.5 mi"},{pm:"2x(5x200) 3k 7.25mi"},{pm:"Mid-week 8.0 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 25 min 6.0mi"},{pm:"Speed maint. 6.75mi"},{pm:"Long 10.5 mi"}], total:"48 mi"},
    {wk:7,days:[{pm:"AE 7.25 mi"},{pm:"Hills 8x300 form 7.5mi"},{pm:"Mid-week 8.25 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 25 min 6.0mi"},{pm:"Speed maint. 7.25mi"},{pm:"Long 10.75 mi"}], total:"50 mi"},
    {wk:"8 cutback",cut:true,days:[{pm:"AE 4.0 mi"},{pm:"2x(4x200) 3k 5.5mi"},{pm:"Mid-week 6.0 mi"},{pm:"Rec 3 mi"},{pm:"AE 5.5 mi"},{pm:"Speed maint. 4.25mi"},{pm:"Long 7.75 mi"}], total:"36 mi"},
  ]},
  { title:"Block 3 - Push toward target mileage", rows:[
    {wk:9,days:[{pm:"AE 7.5 mi"},{pm:"Hills 8x300 form/mod 8.0mi"},{pm:"Mid-week 8.75 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 30 min 6.75mi"},{pm:"Speed maint. 7.5mi"},{pm:"Long 11.5 mi"}], total:"53 mi"},
    {wk:10,days:[{pm:"AE 8.5 mi"},{pm:"2x(5x200) 3k 9.0mi"},{pm:"Mid-week 9.25 mi"},{pm:"Rec 3 mi"},{pm:"Speed maint. 6.5mi"},{pm:"Race 5k",url:"https://first-image.org/fifr/",name:"First Image Fun Run"},{pm:"Long 12.0 mi"}], total:"55 mi"},
    {wk:11,days:[{pm:"AE 8.5 mi"},{pm:"Hills 8x300 form/mod 8.5mi"},{pm:"Mid-week 9.5 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 30 min 6.75mi"},{pm:"Speed maint. 8.5mi"},{pm:"Long 12.25 mi"}], total:"57 mi"},
    {wk:"12 cutback",cut:true,days:[{pm:"AE 5.0 mi"},{pm:"2x(4x200) 3k 6.25mi"},{pm:"Mid-week 6.75 mi"},{pm:"Rec 3 mi"},{pm:"Speed maint. 5.5mi"},{pm:"Race 1mi",url:"https://runsignup.com/rosecitymile",name:"Rose City Mile"},{pm:"Long 9.0 mi"}], total:"41 mi"},
  ]},
  { title:"Block 4 - Peak at 60 mpw, push to 65", rows:[
    {wk:13,days:[{pm:"AE 9.0 mi"},{pm:"Hills 8x300 form/mod 9.0mi"},{pm:"Mid-week 10.0 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 30 min 6.75mi"},{pm:"Speed maint. 9.25mi"},{pm:"Long 13.0 mi"}], total:"60 mi"},
    {wk:14,days:[{pm:"AE 9.25 mi"},{pm:"2x(6x200) 3k 9.5mi"},{pm:"Mid-week 10.25 mi"},{pm:"Rec 3 mi"},{pm:"Fartlek 6x3 min 9.25mi"},{pm:"Speed maint. 7.25mi"},{pm:"Long 13.5 mi"}], total:"62 mi"},
    {wk:15,days:[{pm:"AE 9.75 mi"},{pm:"Hills 8x300 form/mod 10.25mi"},{pm:"Mid-week 10.75 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 35 min 7.5mi"},{pm:"Speed maint. 9.75mi"},{pm:"Long 14.0 mi"}], total:"65 mi"},
    {wk:"16 cutback",cut:true,days:[{pm:"AE 6.25 mi"},{pm:"2x(3x200) 3k 7.0mi"},{pm:"Mid-week 7.75 mi"},{pm:"Rec 3 mi"},{pm:"Speed maint. 7.0mi"},{pm:"Race 5k",url:"https://www.ugmportland.org/pdxrecovers5k",name:"PDX Recovers 5k"},{pm:"Long 10.25 mi"}], total:"46.75 mi"},
  ]},
];
const phase2ablocks = [
  { title:"Week 1 - Complete rest", rows:[
    {wk:1, days:[{pm:"OFF"},{pm:"OFF"},{pm:"OFF"},{pm:"OFF"},{pm:"OFF"},{pm:"OFF"},{pm:"OFF"}], total:"0 mi"},
  ]},
  { title:"Week 2 - Every other day", rows:[
    {wk:2, days:[{pm:"AE 5.5 mi"},{pm:"OFF"},{pm:"Mid-week 6.5 mi"},{pm:"OFF"},{pm:"Speed maint. 4.5mi"},{pm:"Race 5k",noExtras:true,url:"https://www.bowermantc.com/bowerman-5k",name:"Bowerman 5k"},{pm:"Long 7.5 mi"}], total:"30 mi"},
  ]},
  { title:"Week 3 - Resume daily easy running", rows:[
    {wk:"3 cutback",cut:true, days:[{pm:"AE 6.5 mi"},{pm:"Fartlek 8x30s (90s rest) 5.5mi"},{pm:"Mid-week 8.0 mi"},{pm:"Rec 3 mi"},{pm:"Fartlek 8x1min (4min rest) 5.5mi"},{pm:"AE 6.5 mi"},{pm:"Long 12.0 mi"}], total:"47 mi"},
  ]},
  { title:"Week 4 - Resume full schedule", rows:[
    {wk:4, days:[{am:"AM 20 min easy",pm:"AE 8.5 mi"},{pm:"Hills 8x300 form 7.0mi"},{am:"AM 20 min easy",pm:"Mid-week 9.5 mi"},{pm:"Rec 3 mi"},{am:"AM 20 min easy",pm:"Tempo 20 min"},{am:"AM 20 min easy",pm:"Speed maint. 6.5mi"},{pm:"Long 14.0 mi"}], total:"65 mi"},
  ]},
];

// Phase 1b mileage rules (Rubio principles — WU/CD are time-based and adjust naturally with pace):
// Long = ~22.5% of target MPW | Mid = 15% | AE = mid - 1.25 | Rec = 3 mi fixed
// Quality sessions (hills, fartlek, tempo, speed maint.) use generic time-based defs — mileage varies by pace
// AM runs on Mon/Tue/Thu/Fri/Sat (every day except mid-week and long run)
// AM duration: 20 min in block 1, 25 min in block 2. Cutback weeks: no AM runs.
const phase1bblocks = [
  { title:"Block 1 - Build aerobic base", rows:[
    {wk:1, days:[{am:"AM 20 min easy",pm:"AE 8.5 mi"},{am:"AM 20 min easy",pm:"Hills 8x300 form/mod"},{pm:"Mid-week 9.5 mi"},{am:"AM 20 min easy",pm:"Rec 3 mi"},{am:"AM 20 min easy",pm:"Tempo 25 min"},{am:"AM 20 min easy",pm:"Speed maint."},{pm:"Long 14.0 mi"}], total:"65 mi"},
    {wk:2, days:[{am:"AM 20 min easy",pm:"AE 9.0 mi"},{am:"AM 20 min easy",pm:"2x(4x200) 3k"},{pm:"Mid-week 10.25 mi"},{am:"AM 20 min easy",pm:"Rec 3 mi"},{am:"AM 20 min easy",pm:"Tempo 25 min"},{am:"AM 20 min easy",pm:"Speed maint."},{pm:"Long 15.0 mi"}], total:"69 mi"},
    {wk:3, days:[{am:"AM 20 min easy",pm:"AE 9.25 mi"},{am:"AM 20 min easy",pm:"Hills 9x300 form/mod"},{pm:"Mid-week 10.5 mi"},{am:"AM 20 min easy",pm:"Rec 3 mi"},{am:"AM 20 min easy",pm:"Tempo 30 min"},{am:"AM 20 min easy",pm:"Speed maint."},{pm:"Long 16.0 mi"}], total:"70 mi"},
    {wk:"4 cutback",cut:true, days:[{pm:"AE 6.5 mi"},{pm:"2x(3x200) 3k"},{pm:"Mid-week 8.0 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 20 min"},{pm:"Speed maint."},{pm:"Long 12.0 mi"}], total:"47 mi"},
  ]},
  { title:"Block 2 - Consolidate and peak", rows:[
    {wk:5, days:[{am:"AM 25 min easy",pm:"AE 9.25 mi"},{am:"AM 25 min easy",pm:"Hills 10x300 form/mod"},{pm:"Mid-week 10.5 mi"},{am:"AM 25 min easy",pm:"Rec 3 mi"},{am:"AM 25 min easy",pm:"Tempo 30 min"},{am:"AM 25 min easy",pm:"Speed maint."},{pm:"Long 16.0 mi"}], total:"73 mi"},
    {wk:6, days:[{am:"AM 25 min easy",pm:"AE 9.5 mi"},{am:"AM 25 min easy",pm:"2x(5x200) 3k"},{pm:"Mid-week 10.75 mi"},{am:"AM 25 min easy",pm:"Rec 3 mi"},{am:"AM 25 min easy",pm:"Tempo 35 min"},{am:"AM 25 min easy",pm:"Speed maint."},{pm:"Long 16.25 mi"}], total:"75 mi"},
    {wk:7, days:[{am:"AM 25 min easy",pm:"AE 10.0 mi"},{am:"AM 25 min easy",pm:"Hills 10x300 form/mod"},{pm:"Mid-week 11.25 mi"},{am:"AM 25 min easy",pm:"Rec 3 mi"},{am:"AM 25 min easy",pm:"Tempo 35 min"},{am:"AM 25 min easy",pm:"Speed maint."},{pm:"Long 17.0 mi"}], total:"75 mi"},
    {wk:"8 cutback",cut:true, days:[{pm:"AE 7.5 mi"},{pm:"Hills 8x300 form/mod"},{pm:"Mid-week 8.75 mi"},{pm:"Rec 3 mi"},{pm:"Tempo 25 min"},{pm:"Speed maint."},{pm:"Long 13.0 mi"}], total:"52 mi"},
  ]},
];

const overviewPhases = [
  {label:"Phase 0",  sub:"Spring transition",    dates:"Mar-Jul 2026", weeks:16, mi:"50-68 mi",  color:"#FDDDA8", textColor:"#6A3800", id:"p0",  soon:false, desc:"Build mileage to target levels. Establish the daily routine of AM runs, long runs, mid-week runs and recovery days. Volume only - no intensity until mileage is fully adapted to."},
  {label:"Phase 1a", sub:"Active recovery",      dates:"Jul-Aug 2026", weeks:4,  mi:"0-50 mi",   color:"#D8F0C4", textColor:"#1A4800", id:"p1a", soon:false, desc:"Mandatory mental and physical reset. Week 1 completely off. Week 2 run every other day. Week 3 resume easy daily running. Week 4 back to full schedule."},
  {label:"Phase 1b", sub:"XC aerobic endurance", dates:"Aug-Oct 2026", weeks:8,  mi:"65-75 mi",  color:"#8DC86C", textColor:"#0A2E00", id:"p1b", soon:false,  desc:"Cover distance, not pace. All AE runs done conversationally. Two primary workouts per week - tempo and short reps. Begin developing VO2max through aerobic work."},
  {label:"Phase 1c", sub:"XC race prep",         dates:"Oct-Dec 2026", weeks:8,  mi:"55-75 mi",  color:"#3A9828", textColor:"#D8F0C4", id:"p1c", soon:true,  desc:"Raise aerobic and anaerobic conditioning. Boost VO2max to its highest level for the fall. Race strategy becomes important. One race every 3-4 weeks."},
  {label:"Phase 1d", sub:"XC taper",             dates:"Dec 2026",     weeks:2,  mi:"35-55 mi",  color:"#B8E09C", textColor:"#1A4800", id:"p1d", soon:true,  desc:"Round into final racing form. Week 1 at 75-80% mileage, week 2 at 50-60%. Sharper mental focus, light fast strides. Race at end of week 2."},
  {label:"Phase 2a", sub:"Transition",           dates:"Dec 2026",     weeks:2,  mi:"35-55 mi",  color:"#CAD8F8", textColor:"#0A1E70", id:"p2a", soon:true,  desc:"Build mileage back to max levels. Reestablish AM runs, long runs and mid-week runs. Should be back to early-fall mileage levels by Jan 1."},
  {label:"Phase 2b", sub:"Track aerobic endurance",            dates:"Jan-Feb 2027", weeks:9,  mi:"70-75+ mi", color:"#90A8E8", textColor:"#07104A", id:"p2b", soon:true,  desc:"Max mileage phase. Now begin monitoring pace - last 25% of AE runs at 70-75% of 5k fitness. Three workouts per week: faster than 1500 (Mon), 1500 specific (Wed), strength (Sat)."},
  {label:"Phase 2c", sub:"Pre-comp",             dates:"Mar-Apr 2027", weeks:9,  mi:"55-75 mi",  color:"#5848C8", textColor:"#E8E0FF", id:"p2c", soon:true,  desc:"Finally time to become a miler. Workouts rotate around 1500m: one at race pace, one faster (800/400), one slower (3k/5k/tempo). New warm-up routines introduced. 1-2 meets per month."},
  {label:"Phase 2d", sub:"Comp",                 dates:"May-Jun 2027", weeks:9,  mi:"30-55 mi",  color:"#3018A0", textColor:"#E0D8FF", id:"p2d", soon:true,  desc:"Race as much as possible. Low volume, high intensity. Being fresh takes priority over training. All workouts fast and relaxed - never strain to hit splits."},
];

const workoutDefs = {
  "AE run":      {def:["Start at recovery pace and run for 30-120+ minutes.","Let the pace pick up naturally in the last 25% to 70-75% of 5k fitness. Do not force it.","Stay conversational throughout. If you cannot hold a full conversation, you are going too fast.","Run on dirt or hills where possible."]},
  "Mid-week run":{def:["15% of weekly mileage as a single run - at 65 mi/week that is roughly 10 mi.","Run in the hills on dirt where possible.","Start at recovery pace, last portion can pick up to AE pace naturally."]},
  "Long run":    {def:["20-25% of weekly mileage as a single easy run on Sunday.","Start at recovery pace and keep it easy throughout - this is not a workout.","The most important session of the week. Do not skip it."]},
  "Tempo run":   {def:["25-30 min easy run straight into the tempo portion — no break.","20-50 min starting at AE effort (75-80%), building to marathon pace. Let it develop naturally.","4-6 x 100m barefoot strides on grass, 100m jog or 50m walk recovery.","Session total ~6-8 mi depending on tempo duration."]},
  "Hill reps":   {def:["25-30 min easy warm-up (~2.94 mi).","Form reps: uphill at tempo/10k effort. Focus on: tall posture, hips forward, quick turnover, strong push-off. Jog down recovery.","Mod reps (blocks 3-4): same hill at 3k/5k effort, alternating with form reps.","15 min easy cool-down (~1.76 mi). Session total ~7-8.5 mi."]},
  "Fartlek":     {def:["25-30 min easy warm-up (~2.94 mi).","On surges at tempo/10k effort. Off recoveries at solid AE pace — not jogging.","Introduced from week 10. 10x60s early, building to 6x3 min by block 4.","15 min easy cool-down (~1.76 mi). Session total ~6-8 mi."]},
  "Speed maint.":{def:["25-30 min AE warm-up (~2.94 mi), running directly into the 2400m.","2400m stride the straights/jog the turns — first few laps at 3k effort ([3k~100m]/100m), middle at 1500 effort ([1500~100m]/100m), last 1-2 at 800 effort ([800~100m]/100m). All un-timed.","15-20 min easy cool-down (~1.76 mi). Relaxed speed only — never straining."]},
  "Intervals":  {def:["25-30 min easy warm-up (~2.94 mi).","Reps at 3k effort - e.g. 2x(4x200), 2x(5x200), or 3x(4x300). 100m jog between reps, 400m between sets.","Run on grass or dirt. 15 min easy cool-down (~1.76 mi). Session total ~5.5-6.5 mi."]},
  "Race 1mi":    {def:["20 min easy warm-up — finish with 4-6 strides building to race effort.","Race the mile at goal pace. Hit even splits — first lap should feel controlled.","10 min easy cool-down — flush out lactic acid.","Session total ~4-5 mi."]},
  "Race 5k":     {def:["20 min easy warm-up — finish with 4-6 strides building to race effort.","Race at goal pace. Start controlled — do not go out too fast in the first km.","10 min easy cool-down — flush out lactic acid.","Session total ~6-7 mi."]},
  "Recovery":    {def:["20-45 min of slow, easy jogging. No faster than 65% of 5k pace at any point.","The goal is to flush out fatigue - not to add fitness.","Can substitute with a hike, swim, or bike if legs are very tired."]},
  "AM run":      {def:["20-40 min easy recovery pace run before the main afternoon session.","Optional but strongly recommended on non-cutback weeks.","Keep it truly easy - this is active recovery, not extra training."]},
  "Prehab BL":   {def:["Bone Loading — done pre-run.","40 jumps: split box jump or lateral hurdle hop.","All-out effort on each jump. Full reset between reps."]},
  "Prehab TL":   {def:["Tendon Loading — done pre-run.","Helicopter Lunge x24 total reps.","Swiss Curl x24 total reps.","Calf Raise x24 total reps."]},
  "Strength":    {def:["Coming soon."]},
  "Yoga":        {def:["20-30 min session — ideally after the main run while muscles are warm.","Focus on runner-specific tightness: hip flexors, hamstrings, calves, glutes, and lower back.","Hold each pose 45-90 seconds. Breathe slowly and let the stretch deepen — do not force range of motion."]},
  "Recovery Tools":{def:["10 min total — 1-2 minutes per muscle group. Quality over quantity.","Foam roller: slow passes over quads, hamstrings, calves, glutes, and IT band. Pause on tender spots.","Massage gun: target sore or tight areas at a moderate speed. Avoid bony areas and tendons."]},
  "FAKH S1":     {rounds:[
    {round:"2 rounds",exercises:["3-way calf raise x10 per direction","Tib raise x15"]},
    {round:"3 rounds",exercises:["Lateral band walks x1 min (4 steps R, 4 steps L)","Single leg RDL to knee drive x8 per leg"]},
    {round:"3 rounds",exercises:["Isometric heel floating split squat x30 sec per leg","Single leg slider curl x12 per leg"]},
    {round:"3 rounds",exercises:["Single leg grid jump x30 sec per leg","Deep squat hold x45 sec"]},
  ]},
  "FAKH S2":     {rounds:[
    {round:"2 rounds",exercises:["Toe walk forward and reverse x1 min","Heel walks forward and reverse x1 min"]},
    {round:"3 rounds",exercises:["Banded clamshells x12 per side","B-stance dumbbell RDL x10 per leg"]},
    {round:"3 rounds",exercises:["Eccentric rear elevated split squat x10 per leg (3 sec descent, 1 sec pause)","Jane Fonda complex x8 per movement per leg"]},
    {round:"3 rounds",exercises:["Depth drops with hold x10","Pistol box squats x8 per leg"]},
  ]},
  "FAKH S3":     {rounds:[
    {round:"2 rounds",exercises:["Lateral toe walk x1 min (4-6 steps each direction)","Deficit tib raise x12"]},
    {round:"3 rounds",exercises:["Glute medius isometric wall lean x20-30 sec per side","Tempo cyclist goblet squat x12 (3 sec descent, 1 sec pause, fast ascent)"]},
    {round:"3 rounds",exercises:["Mastodon complex x8 per leg per movement","Toe elevated RDL x12"]},
    {round:"3 rounds",exercises:["Pogo jumps x15","Dumbbell L-sit over x10 per side"]},
  ]},
  "RR Prec 1":   {rounds:[

    {round:"Core Circuit — 3 rounds (~15-20 min) · no equipment",exercises:["Pigeon Hip Extension x10 each side","Donkey Taps x20 each leg alternating","Tippy Twist x8 each side","Frog Bridge x20","Bear Walk x30 steps forward and backward","Lateral Hurdle Hop x20 hops","Burpees x10"]},
  ]},
  "RR Prec 2":   {rounds:[

    {round:"Hip Circuit — 2 rounds (~15-20 min) · no equipment",exercises:["Twisted Warrior x10 each leg","Butt Squats x20 each side","Pigeon Hip Extension x10 each side","Glute Rainbow x10 each side","Standing Hip Circles x5 each side","Tippy Twist x8 each side","Frog Bridge x25","Lateral Hurdle Hop x20 hops"]},
  ]},
  "RR Prec 3":   {rounds:[

    {round:"Band Circuit — warm-up · resistance band",exercises:["Banded Arm Circles x20","Pull-Aparts x20"]},
    {round:"Band Circuit — 2 rounds (~15-20 min)",exercises:["Long Arm Band Squat x10 each side","Banded Hip Twist x20 each side","Bear Walk x30 steps","Band Drive Thru x10 each side","Thread the Needle Plank x20 each side"]},
    {round:"Band Circuit — cool-down",exercises:["Banded Arm Circles x20","Pull-Aparts x20"]},
  ]},
  "RR Prec 4":   {rounds:[

    {round:"Sling Circuit — 2 rounds (~15-20 min) · suspension trainer",exercises:["Sling Adductor x8 each side","Sling Abductor x8 each side","Rotisserie x8 each side","Reach Out x8","Sling Push-Ups x8","Sling Back Lunge x8 each side","Sling Row x8","Sling Pistol Squat x8 each side"]},
  ]},
  "RR Prec 5":   {rounds:[

    {round:"Ball Circuit — 2 rounds (~15-20 min) · Swiss ball",exercises:["Twisted Warrior x10 each leg","Ball Bridge Twist x20","Donkey Taps x10 each leg alternating","Super Swiss Side Plank x10 each side","Swiss Ball Tuck Twist x10 each side","Tippy Twist x10 each leg","Push-Ups x10 (feet on Swiss ball)"]},
  ]},
  "RR Prec 6":   {rounds:[

    {round:"MOBO Circuit (~15-20 min) · MOBO board + resistance band",exercises:["Foot Rocks x20 each foot","Foot Band Twist x30","Star Squats x2 sets of 5 each leg","Everted Pace Rock x3 min each leg","Banded Foot Rocks x20 each foot"]},
  ]},
  "RR Prec 7":   {rounds:[

    {round:"Hip Runs (~30-45 min) · resistance band · warm-up",exercises:["0.5 mi easy run","Hip Series: Kneeling Banded Deadlift x10","Hip Series: Band Drive Thru x8 each side","Hip Series: Banded Hip Drag x8 each side","Hip Series: Twisted Warrior x8 each leg"]},
    {round:"Hip Runs — repeat Hip Series between each segment",exercises:["0.25 mi easy — Hip Series","0.25 mi building to 80% — Hip Series","0.25 mi building to 80% — Hip Series","1 mi easy with 6x10s surges to 80% — Hip Series","1 mi easy with 6x10s surges to 80% — Hip Series"]},
  ]},
  "RR Perf 8":   {rounds:[

    {round:"Performance Prep — Workout 8 · warm-up (~30 min) · gym required",exercises:["Banded Arm Circles x20","Pull-Aparts x20","Overhead Carry x1 min","Chair of Death Squat x25","Single-Leg Deadlift with Dowel x25 each side","Kettlebell Squat x20"]},
    {round:"Main Set",exercises:["Landmine Single-Leg Deadlift 3x8 each side","Squat 3x8","Kettlebell Swing 3x12","Suitcase Carry 4x30sec (2 each side) with 45sec rest"]},
  ]},
  "RR Perf 9":   {rounds:[

    {round:"Single-Leg Focus — Workout 9 · gym required · Warm-Up",exercises:["Medball Twist x80","Super Swiss Side Plank x25 each side","Long Arm Band Squat x20 each side","Archer Press Bridge x2x8"]},
    {round:"Main Set",exercises:["Landmine Single-Leg Deadlift x3x8 each side","Split Squat x3x8 each side","Hip Thrust x3x8","Waiter Carry x2x30sec each side"]},
  ]},
  "RR Perf 10":  {rounds:[

    {round:"Horizontal Force — Workout 10 · warm-up (~30 min) · gym required",exercises:["Long Arm Band Squat x20 each side","Thread the Needle Plank x20 each side","Archer Press Bridge x2x6 each side","Split Box Jump x10 each leg alternating"]},
    {round:"Main Set",exercises:["Romanian Deadlift x3-6","Kettlebell Swing x3-6","Hip Thrust x3-6","Farmer Carry x3x40sec walks"]},
  ]},
  "RR Perf 11":  {rounds:[

    {round:"Vertical Force — Workout 11 · warm-up (~45 min) · gym required",exercises:["Rotisserie x6 each side","Reach Out x20","Hang Spine Twist x40","Plyometric Jump x1x6"]},
    {round:"Main Set",exercises:["Squat x4-6","Banded Tippy Bird x3x10 each leg","Box Squat Jump x4-6","Farmer Carry x3x40sec walks"]},
  ]},
  "RR Perf 16":  {rounds:[
    {round:"Powerball — Workout 16 · cutback week (~30 min) · medicine ball",exercises:["0.5 mi easy warm-up","Medball Twist x40"]},
    {round:"Main Set — 3 sets, rest 1 min between exercises",exercises:["Medball Twist 'N' Toss x3-8 throws","Medball Triple Bound x2-3 reps","Medball Acceleration Sprint x5x2 min","Medball Push Press x3-5 throws","Medball Granny Toss x5 throws"]},
  ]},

  "Rec 3 mi":    {def:["3 miles very easy — fixed recovery day all 16 weeks. No faster than 65% of 5k pace (~8:40+/mi). Flush the fatigue, nothing more."]},
  "AM 20-40 min easy":{def:["20-40 min easy AM run before the afternoon session. Optional but recommended.","Triggers elevated growth hormone levels that make the PM workout feel easier.","Keep it truly easy - recovery pace only."]},
  "AM 20 min easy":{def:["20 min easy AM run before the afternoon session. Optional but recommended.","Triggers elevated growth hormone levels that make the PM workout feel easier.","Keep it truly easy - recovery pace only."]},
  "AM 25 min easy":{def:["25 min easy AM run before the afternoon session.","Keep it truly easy - recovery pace only.","Duration builds from 20 min as the phase progresses."]},
  "Tempo 15 min":{def:["25-30 min easy warm-up (~2.94 mi), running directly into the tempo.","15 min starting at AE effort (75-80%), building to marathon pace. Let the pace develop naturally — do not force it.","4-6 x 100m barefoot strides on grass (~0.37 mi), 100m jog or 50m walk recovery. Session total ~6 mi."]},
  "Tempo 20 min":{def:["25-30 min easy warm-up (~2.94 mi), running directly into the tempo.","20 min starting at AE effort (75-80%), building to marathon pace. Let the pace develop naturally — do not force it.","4-6 x 100m barefoot strides on grass (~0.37 mi), 100m jog or 50m walk recovery. Session total ~6.3 mi."]},
  "Tempo 25 min":{def:["25-30 min easy warm-up (~2.94 mi), running directly into the tempo.","25 min starting at AE effort (75-80%), building to marathon pace. Let the pace develop naturally — do not force it.","4-6 x 100m barefoot strides on grass (~0.37 mi), 100m jog or 50m walk recovery. Session total ~6.7 mi."]},
  "Tempo 30 min":{def:["25-30 min easy warm-up (~2.94 mi), running directly into the tempo.","30 min starting at AE effort (75-80%), building to marathon pace. Let the pace develop naturally — do not force it.","4-6 x 100m barefoot strides on grass (~0.37 mi), 100m jog or 50m walk recovery. Session total ~7.4 mi."]},
  "Tempo 35 min":{def:["25-30 min easy warm-up (~2.94 mi), running directly into the tempo.","35 min starting at AE effort (75-80%), building to marathon pace. Let the pace develop naturally — do not force it.","4-6 x 100m barefoot strides on grass (~0.37 mi), 100m jog or 50m walk recovery. Session total ~8.1 mi."]},
  // Per-week workout defs — WU/CD sized to hit exact session total (WU ~0.6mi longer than CD)
  "2x(3x200) 3k 4.75mi":{def:["Warm-up: 2.0 mi easy.","2 sets of 3 x 200m at 3k effort (~6:18/mi). 100m jog between reps, 400m jog between sets. Run on grass or dirt.","Cool-down: 1.5 mi easy. Session total 4.75 mi."]},
  "2x(3x200) 3k 5.75mi":{def:["Warm-up: 2.5 mi easy.","2 sets of 3 x 200m at 3k effort (~6:18/mi). 100m jog between reps, 400m jog between sets. Run on grass or dirt.","Cool-down: 2.0 mi easy. Session total 5.75 mi."]},
  "2x(3x200) 3k 7.0mi":{def:["Warm-up: 3.25 mi easy.","2 sets of 3 x 200m at 3k effort (~6:18/mi). 100m jog between reps, 400m jog between sets. Run on grass or dirt.","Cool-down: 2.5 mi easy. Session total 7.0 mi."]},
  "2x(4x200) 3k 5.5mi":{def:["Warm-up: 2.25 mi easy.","2 sets of 4 x 200m at 3k effort (~6:18/mi). 100m jog between reps, 400m jog between sets. Run on grass or dirt.","Cool-down: 1.5 mi easy. Session total 5.5 mi."]},
  "2x(4x200) 3k 6.25mi":{def:["Warm-up: 2.5 mi easy.","2 sets of 4 x 200m at 3k effort (~6:18/mi). 100m jog between reps, 400m jog between sets. Run on grass or dirt.","Cool-down: 2.0 mi easy. Session total 6.25 mi."]},
  "2x(5x200) 3k 7.25mi":{def:["Warm-up: 3.0 mi easy.","2 sets of 5 x 200m at 3k effort (~6:18/mi). 100m jog between reps, 400m jog between sets. Run on grass or dirt.","Cool-down: 2.25 mi easy. Session total 7.25 mi."]},
  "2x(5x200) 3k 8.25mi":{def:["Warm-up: 3.5 mi easy.","2 sets of 5 x 200m at 3k effort (~6:18/mi). 100m jog between reps, 400m jog between sets. Run on grass or dirt.","Cool-down: 2.75 mi easy. Session total 8.25 mi."]},
  "2x(5x200) 3k 9.0mi":{def:["Warm-up: 4.0 mi easy.","2 sets of 5 x 200m at 3k effort (~6:18/mi). 100m jog between reps, 400m jog between sets. Run on grass or dirt.","Cool-down: 2.75 mi easy. Session total 9.0 mi."]},
  "2x(6x200) 3k 9.5mi":{def:["Warm-up: 3.75 mi easy.","2 sets of 6 x 200m at 3k effort (~6:18/mi). 100m jog between reps, 400m jog between sets. Run on grass or dirt.","Cool-down: 3.25 mi easy. Session total 9.5 mi."]},
  "Fartlek 8x30s (90s rest) 5.5mi":  {def:["Warm-up: 1.75 mi easy.","8 x 30 sec ON at tempo/10k effort / 90 sec OFF at solid AE pace — not jogging.","Cool-down: 1.5 mi easy. Session total 5.5 mi."]},
  "Fartlek 8x1min (4min rest) 5.5mi": {def:["Warm-up: 0.5 mi easy.","8 x 1 min ON at tempo/10k effort / 4 min OFF at solid AE pace — not jogging.","Cool-down: 0.5 mi easy. Session total 5.5 mi."]},
  "Fartlek 10x60s 8.25mi":{def:["Warm-up: 3.25 mi easy.","10 x 60 sec ON at tempo/10k effort / 60 sec OFF at solid AE pace — not jogging.","Cool-down: 2.75 mi easy. Session total 8.25 mi."]},
  "Fartlek 6x3 min 9.25mi":{def:["Warm-up: 2.75 mi easy.","6 x 3 min ON at tempo/10k effort / 3 min OFF at solid AE pace — not jogging.","Cool-down: 2.25 mi easy. Session total 9.25 mi."]},
  "Hills 6x300 form 6.0mi":{def:["Warm-up: 2.25 mi easy.","6 x 300m gradual uphill at FORM effort (tempo/10k). Tall posture, hips forward, quick turnover, strong push-off. Jog down recovery.","Cool-down: 1.5 mi easy. Session total 6.0 mi."]},
  "Hills 7x300 form 6.5mi":{def:["Warm-up: 2.25 mi easy.","7 x 300m gradual uphill at FORM effort (tempo/10k). Tall posture, hips forward, quick turnover, strong push-off. Jog down recovery.","Cool-down: 1.75 mi easy. Session total 6.5 mi."]},
  "Hills 8x300 form 7.0mi":{def:["Warm-up: 2.25 mi easy.","8 x 300m gradual uphill at FORM effort (tempo/10k). Tall posture, hips forward, quick turnover, strong push-off. Jog down recovery.","Cool-down: 1.75 mi easy. Session total 7.0 mi."]},
  "Hills 8x300 form 7.5mi":{def:["Warm-up: 2.5 mi easy.","8 x 300m gradual uphill at FORM effort (tempo/10k). Tall posture, hips forward, quick turnover, strong push-off. Jog down recovery.","Cool-down: 2.0 mi easy. Session total 7.5 mi."]},
  "Hills 8x300 form/mod 10.25mi":{def:["Warm-up: 4.0 mi easy.","8 x 300m gradual uphill alternating FORM (tempo/10k) and MODERATE (3k/5k) reps. Usually 3-5 sec difference. Jog down recovery.","Cool-down: 3.25 mi easy. Session total 10.25 mi."]},
  "Hills 8x300 form/mod 8.0mi":{def:["Warm-up: 2.75 mi easy.","8 x 300m gradual uphill alternating FORM (tempo/10k) and MODERATE (3k/5k) reps. Usually 3-5 sec difference. Jog down recovery.","Cool-down: 2.25 mi easy. Session total 8.0 mi."]},
  "Hills 8x300 form/mod 8.5mi":{def:["Warm-up: 3.0 mi easy.","8 x 300m gradual uphill alternating FORM (tempo/10k) and MODERATE (3k/5k) reps. Usually 3-5 sec difference. Jog down recovery.","Cool-down: 2.5 mi easy. Session total 8.5 mi."]},
  "Hills 8x300 form/mod 9.0mi":{def:["Warm-up: 3.25 mi easy.","8 x 300m gradual uphill alternating FORM (tempo/10k) and MODERATE (3k/5k) reps. Usually 3-5 sec difference. Jog down recovery.","Cool-down: 2.75 mi easy. Session total 9.0 mi."]},
  "Speed maint. 3.75mi":{def:["Warm-up: 1.5 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 0.75 mi easy. Session total 3.75 mi. Relaxed speed only — never straining."]},
  "Speed maint. 4.25mi":{def:["Warm-up: 1.75 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 1.0 mi easy. Session total 4.25 mi. Relaxed speed only — never straining."]},
  "Speed maint. 4.5mi":{def:["Warm-up: 1.75 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 1.25 mi easy. Session total 4.5 mi. Relaxed speed only — never straining."]},
  "Speed maint. 4.75mi":{def:["Warm-up: 2.0 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 1.25 mi easy. Session total 4.75 mi. Relaxed speed only — never straining."]},
  "Speed maint. 5.0mi":{def:["Warm-up: 2.0 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 1.5 mi easy. Session total 5.0 mi. Relaxed speed only — never straining."]},
  "Speed maint. 5.25mi":{def:["Warm-up: 2.25 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 1.5 mi easy. Session total 5.25 mi. Relaxed speed only — never straining."]},
  "Speed maint. 5.5mi":{def:["Warm-up: 2.25 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 1.75 mi easy. Session total 5.5 mi. Relaxed speed only — never straining."]},
  "Speed maint. 5.75mi":{def:["Warm-up: 2.5 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 1.75 mi easy. Session total 5.75 mi. Relaxed speed only — never straining."]},
  "Speed maint. 6.25mi":{def:["Warm-up: 2.75 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 2.0 mi easy. Session total 6.25 mi. Relaxed speed only — never straining."]},
  "Speed maint. 6.5mi":{def:["Warm-up: 2.75 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 2.25 mi easy. Session total 6.5 mi. Relaxed speed only — never straining."]},
  "Speed maint. 6.75mi":{def:["Warm-up: 3.0 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 2.25 mi easy. Session total 6.75 mi. Relaxed speed only — never straining."]},
  "Speed maint. 7.0mi":{def:["Warm-up: 3.0 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 2.5 mi easy. Session total 7.0 mi. Relaxed speed only — never straining."]},
  "Speed maint. 7.25mi":{def:["Warm-up: 3.25 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 2.5 mi easy. Session total 7.25 mi. Relaxed speed only — never straining."]},
  "Speed maint. 7.5mi":{def:["Warm-up: 3.25 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 2.75 mi easy. Session total 7.5 mi. Relaxed speed only — never straining."]},
  "Speed maint. 8.5mi":{def:["Warm-up: 4.0 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 3.0 mi easy. Session total 8.5 mi. Relaxed speed only — never straining."]},
  "Speed maint. 9.25mi":{def:["Warm-up: 4.5 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 3.25 mi easy. Session total 9.25 mi. Relaxed speed only — never straining."]},
  "Speed maint. 9.75mi":{def:["Warm-up: 4.75 mi easy AE pace.","2400m stride the straights / jog the turns — first 2 laps at 3k effort ([3k~100m]/100m), middle 2 at 1500 effort ([1500~100m]/100m), last 2 at 800 effort ([800~100m]/100m).","Cool-down: 3.5 mi easy. Session total 9.75 mi. Relaxed speed only — never straining."]},
  "Tempo 15 min 4.75mi":{def:["20 min easy warm-up (~2.35 mi), running directly into the tempo.","15 min at tempo effort (~7:30/mi, comfortably hard).","4-6 x 100m barefoot strides on grass (~0.37 mi), 100m jog or 50m walk recovery. Session total 4.75 mi."]},
  "Tempo 20 min 5.5mi":{def:["20 min easy warm-up (~2.35 mi), running directly into the tempo.","20 min at tempo effort (~7:30/mi, comfortably hard).","4-6 x 100m barefoot strides on grass (~0.37 mi), 100m jog or 50m walk recovery. Session total 5.5 mi."]},
  "Tempo 25 min 6.0mi":{def:["20 min easy warm-up (~2.35 mi), running directly into the tempo.","25 min at tempo effort (~7:30/mi, comfortably hard).","4-6 x 100m barefoot strides on grass (~0.37 mi), 100m jog or 50m walk recovery. Session total 6.0 mi."]},
  "Tempo 30 min 6.75mi":{def:["20 min easy warm-up (~2.35 mi), running directly into the tempo.","30 min at tempo effort (~7:30/mi, comfortably hard).","4-6 x 100m barefoot strides on grass (~0.37 mi), 100m jog or 50m walk recovery. Session total 6.75 mi."]},
  "Tempo 35 min 7.5mi":{def:["20 min easy warm-up (~2.35 mi), running directly into the tempo.","35 min at tempo effort (~7:30/mi, comfortably hard).","4-6 x 100m barefoot strides on grass (~0.37 mi), 100m jog or 50m walk recovery. Session total 7.5 mi."]},
  "Tempo 20 min 6.0mi":{def:["Warm-up: 1.75 mi easy, running directly into the tempo.","20 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 1.25 mi easy. Session total 6.0 mi."]},
  "Tempo 20 min 6.25mi":{def:["Warm-up: 2.0 mi easy, running directly into the tempo.","20 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 1.25 mi easy. Session total 6.25 mi."]},
  "Tempo 20 min 6.5mi":{def:["Warm-up: 2.0 mi easy, running directly into the tempo.","20 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 1.5 mi easy. Session total 6.5 mi."]},
  "Tempo 20 min 7.0mi":{def:["Warm-up: 2.25 mi easy, running directly into the tempo.","20 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 1.75 mi easy. Session total 7.0 mi."]},
  "Tempo 25 min 7.0mi":{def:["Warm-up: 2.0 mi easy, running directly into the tempo.","25 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 1.25 mi easy. Session total 7.0 mi."]},
  "Tempo 25 min 7.25mi":{def:["Warm-up: 2.0 mi easy, running directly into the tempo.","25 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 1.5 mi easy. Session total 7.25 mi."]},
  "Tempo 25 min 7.5mi":{def:["Warm-up: 2.25 mi easy, running directly into the tempo.","25 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 1.5 mi easy. Session total 7.5 mi."]},
  "Tempo 30 min 8.0mi":{def:["Warm-up: 2.0 mi easy, running directly into the tempo.","30 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 1.5 mi easy. Session total 8.0 mi."]},
  "Tempo 30 min 8.5mi":{def:["Warm-up: 2.25 mi easy, running directly into the tempo.","30 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 1.75 mi easy. Session total 8.5 mi."]},
  "Tempo 30 min 9.0mi":{def:["Warm-up: 2.5 mi easy, running directly into the tempo.","30 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 2.0 mi easy. Session total 9.0 mi."]},
  "Tempo 35 min 9.75mi":{def:["Warm-up: 2.75 mi easy, running directly into the tempo.","35 min at tempo effort (~7:30/mi, comfortably hard). Finish with 4 x 100m strides on grass.","Cool-down: 2.0 mi easy. Session total 9.75 mi."]},
  "Hills 6x300 form":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","6 x 300m gradual uphill concentrating on great form. Jog down recoveries.","15-20 min easy cool-down (~1.76 mi). Session total ~6 mi."]},
  "Hills 7x300 form":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","7 x 300m gradual uphill concentrating on great form. Jog down recoveries.","15-20 min easy cool-down (~1.76 mi). Session total ~6.4 mi."]},
  "Hills 8x300 form":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","8 x 300m gradual uphill concentrating on great form. Jog down recoveries.","15-20 min easy cool-down (~1.76 mi). Session total ~6.8 mi."]},
  "Hills 8x300 form/mod":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","8 x 300m gradual uphill alternating: FORM reps (tempo/10k effort) and MODERATE reps (3k/5k effort). Jog down recovery. Usually 3-5 sec difference between form and moderate reps.","15-20 min easy cool-down (~1.76 mi). Session total ~6.8 mi."]},
  "Hills 9x300 form/mod":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","9 x 300m gradual uphill alternating: FORM reps (tempo/10k effort) and MODERATE reps (3k/5k effort). Jog down recovery.","15-20 min easy cool-down (~1.76 mi). Session total ~7.1 mi."]},
  "Hills 10x300 form/mod":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","10 x 300m gradual uphill alternating: FORM reps (tempo/10k effort) and MODERATE reps (3k/5k effort). Jog down recovery.","15-20 min easy cool-down (~1.76 mi). Session total ~7.5 mi."]},
  "Hills 9x300 form/mod 8.25mi":{def:["Warm-up: 3.0 mi easy.","9 x 300m gradual uphill alternating FORM (tempo/10k) and MODERATE (3k/5k) reps. Usually 3-5 sec difference. Jog down recovery.","Cool-down: 2.0 mi easy. Session total 8.25 mi."]},
  "Hills 10x300 form/mod 8.5mi":{def:["Warm-up: 3.0 mi easy.","10 x 300m gradual uphill alternating FORM (tempo/10k) and MODERATE (3k/5k) reps. Usually 3-5 sec difference. Jog down recovery.","Cool-down: 2.25 mi easy. Session total 8.5 mi."]},
  "Hills 10x300 form/mod 9.0mi":{def:["Warm-up: 3.25 mi easy.","10 x 300m gradual uphill alternating FORM (tempo/10k) and MODERATE (3k/5k) reps. Usually 3-5 sec difference. Jog down recovery.","Cool-down: 2.5 mi easy. Session total 9.0 mi."]},
  "Fartlek 4x3 min 7.5mi":{def:["Warm-up: 2.25 mi easy.","4 x 3 min ON at tempo/10k effort / 3 min OFF at solid AE pace — not jogging. Total fartlek ~24 min.","Cool-down: 2.25 mi easy. Session total 7.5 mi."]},
  "Fartlek 10x60s":{def:["25-30 min easy warm-up (~2.94 mi).","10 x 60 sec ON at tempo/10k effort / 60 sec OFF at solid AE pace - not jogging. Total on/off time: ~20 min.","15 min easy cool-down (~1.76 mi). Session total ~7.1 mi."]},
  "Fartlek 4x3 min":{def:["25-30 min easy warm-up (~2.94 mi).","4 x 3 min ON at tempo/10k effort / 3 min OFF at solid AE pace. Total on/off time: ~24 min.","15 min easy cool-down (~1.76 mi). Session total ~7.6 mi."]},
  "Fartlek 6x3 min":{def:["25-30 min easy warm-up (~2.94 mi).","6 x 3 min ON at tempo/10k effort / 3 min OFF at solid AE pace. Total on/off time: ~36 min.","15 min easy cool-down (~1.76 mi). Session total ~8.8 mi."]},
  "2x(3x200) 3k":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","2 sets of 3 x 200m at 3k effort. 100m jog recovery between reps, 400m jog between sets. Run on grass or dirt.","15-20 min easy cool-down (~1.76 mi). Session total ~5.1 mi."]},
  "2x(4x200) 3k":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","2 sets of 4 x 200m at 3k effort. 100m jog recovery between reps, 400m jog between sets. Run on grass or dirt.","15-20 min easy cool-down (~1.76 mi). Session total ~5.1 mi."]},
  "2x(5x200) 3k":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","2 sets of 5 x 200m at 3k effort. 100m jog recovery between reps, 400m jog between sets. Run on grass or dirt.","15-20 min easy cool-down (~1.76 mi). Session total ~5.6 mi."]},
  "2x(6x200) 3k":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","2 sets of 6 x 200m at 3k effort. 100m jog recovery between reps, 400m jog between sets. Run on grass or dirt.","15-20 min easy cool-down (~1.76 mi). Session total ~5.6 mi."]},
  "3x(4x300) 3k":{def:["25-30 min easy warm-up (~2.94 mi), then 4-6 strides (2-3 at 3k, 2-3 at 1500 effort).","3 sets of 4 x 300m at 3k effort. 100m jog recovery between reps, 400m jog between sets. Run on grass or dirt.","15-20 min easy cool-down (~1.76 mi). Session total ~6.1 mi."]},
  "OFF":         {def:["Complete rest day. No running, no cross-training. Full recovery."]},
};

// Single source of truth for workout type attributes.
// Each entry matches keys by prefix/exact and defines category, bg, fg.
const workoutTypeRegistry = [
  { match: k => /^AE /.test(k),                   category:"Easy / AE",     bg:"#BAD8F2", fg:"#0D2B4A" },
  { match: k => /^Mid-week /.test(k),              category:"Mid-week",      bg:"#6AABD6", fg:"#061A2E" },
  { match: k => /^Long /.test(k),                  category:"Long run",      bg:"#2171A8", fg:"#EBF4FD" },
  { match: k => /^Tempo /.test(k),                 category:"Tempo",         bg:"#3E8E5C", fg:"#D8F0E0" },
  { match: k => /^Hills? /.test(k),                category:"Hill reps",     bg:"#8CC9A0", fg:"#0D3520" },
  { match: k => /^Fartlek/.test(k),                category:"Fartlek",       bg:"#6BBF82", fg:"#0D3520" },
  { match: k => /^Speed maint\./.test(k),          category:"Speed maint.",  bg:"#D8F0E0", fg:"#1A5230" },
  { match: k => /^\d+x\(/.test(k)||/^3x\(/.test(k), category:"Intervals",   bg:"#1F6B40", fg:"#D0EDDA" },
  { match: k => /^Race /.test(k),                  category:"Race",          bg:"#222222", fg:"#ffffff" },
  { match: k => /^Rec /.test(k)||k==="Recovery",   category:"Recovery",      bg:"#EBF4FD", fg:"#1B3A5C" },
  { match: k => /^AM /.test(k),                    category:"AM run",        bg:"#EBF4FD", fg:"#1B3A5C" },
  { match: k => /^(Prehab|FAKH S|RR (Prec|Perf)|Push ups|Pull ups|Strength|MWF S)/.test(k),
                                                    category:"Strength",      bg:"#FDDEDE", fg:"#8B1A1A" },
  { match: k => k==="Yoga",                        category:"Yoga",          bg:"#7B5EA7", fg:"#EDE8FB" },
  { match: k => k==="Recovery Tools",              category:"Recovery Tools",bg:"#EDE8FB", fg:"#3D2A8A" },
  { match: k => k==="OFF",                         category:"Rest",          bg:"#F1EFE8", fg:"#888780" },
];

const resolveType = key => workoutTypeRegistry.find(t => t.match(key)) ?? null;

const getWorkoutDef = (key) => {
  const type = resolveType(key);
  const bg = type?.bg ?? "#F4C0D1";
  const color = type?.fg ?? "#72243E";
  const staticDef = workoutDefs[key];
  if (staticDef) return { bg, color, ...staticDef };
  let m;
  m = key.match(/^AE ([\d.]+) (mi|min)$/);
  if (m) return { bg, color, def:[m[2]==="min"
    ? `${m[1]} min easy run at recovery/AE pace. Stay conversational throughout.`
    : `${m[1]} miles at easy/AE pace. Start at recovery pace, let it pick up naturally. Stay conversational throughout.`]};
  m = key.match(/^Mid-week ([\d.]+) mi$/);
  if (m) return { bg, color, def:[`${m[1]} miles — 15% of weekly mileage. Run in the hills on dirt. Start easy, last portion can pick up to AE pace.`]};
  m = key.match(/^Long ([\d.]+) mi$/);
  if (m) return { bg, color, def:[`${m[1]} miles easy — ${parseFloat(m[1])>=15?"~22.5%":"~20%"} of weekly mileage. Start easy and stay easy throughout.`]};
  return null;
};

const pillLabel = (t) => {
  let m;
  m = t.match(/^AE ([\d.]+) (mi|min)$/);          if (m) return ["Easy / AE",    `${m[1]} ${m[2]}`];
  m = t.match(/^Mid-week ([\d.]+) mi$/);           if (m) return ["Mid-week",     `${m[1]} mi`];
  m = t.match(/^Long ([\d.]+) mi$/);               if (m) return ["Long run",     `${m[1]} mi`];
  m = t.match(/^Tempo (\d+ min)/);                 if (m) return ["Tempo",        m[1]];
  m = t.match(/^Speed maint\./);                   if (m) return ["Speed maint.", "2400m"];
  m = t.match(/^Hills (\d+x\d+) form(\/mod)?/);   if (m) return ["Hill reps",    `${m[1]} ${m[2]?"f/m":"form"}`];
  m = t.match(/^Fartlek (.+?)(?:\s+[\d.]+mi)?$/);  if (m) return ["Fartlek",      m[1]];
  m = t.match(/^(\d+x\(\d+x\d+\)|3x\(\d+x\d+\)) 3k/); if (m) return ["Intervals", m[1]];
  m = t.match(/^Rec(?:overy)? ([\d.]+ mi)/);       if (m) return ["Recovery",     m[1]];
  m = t.match(/^AM ([\d-]+ min)/);                 if (m) return ["AM run",       m[1]];
  m = t.match(/^(FAKH S\d|RR (Prec|Perf) \d+)/);  if (m) return ["Strength",     t];
  const staticSpecs = {
    "Race 1mi":["Race","1 mi"], "Race 5k":["Race","5k"],
    "Prehab BL":["Prehab","bone load"], "Prehab TL":["Prehab","tendon load"],
    "Yoga":["Yoga","20-30 min"], "Recovery Tools":["Recovery Tools","~10 min"],
    "OFF":["Rest","OFF"],
    "Push ups":["Strength","Push ups"], "Pull ups":["Strength","Pull ups"],
    "Strength Core":["Strength","Core"], "MWF S":["Strength","MWF"],
  };
  if (staticSpecs[t]) return staticSpecs[t];
  const type = resolveType(t);
  return type ? [type.category, ""] : [t, ""];
};

const isHexDark = (hex) => { const n=parseInt(hex.replace('#',''),16); return ((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000 < 128; };

const getColor = (t) => {
  const type = resolveType(t);
  return type ? [type.bg, type.fg] : ["#F4C0D1","#72243E"];
};

const catMinPerMile = (cat, b4) => {
  const step = b4 / 15;
  const off = {"Recovery":6*step+11,"AM run":6*step+11,"Tempo":5*step,"Hill reps":6*step+8,"Fartlek":6*step+5}[cat] ?? 6*step+8;
  return Math.round(b4 + off) * 4 / 60;
};

const getSpecEstimate = (cat, spec, minPerMile) => {
  if (!spec || !minPerMile) return null;
  if (cat === "Race") return null;
  const nonRunning = ["Yoga","Recovery Tools","Strength"];
  const miMatch = spec.match(/^([\d.]+)\s*mi$/);
  if (miMatch) {
    const mins = Math.round(parseFloat(miMatch[1]) * minPerMile);
    return mins < 60 ? `~${mins} min` : `~${Math.floor(mins/60)}:${(mins%60).toString().padStart(2,"0")}`;
  }
  const minMatch = spec.match(/^(\d+)\s*min$/);
  if (minMatch && !nonRunning.includes(cat)) {
    return `~${Math.round(parseFloat(minMatch[1]) / minPerMile * 10) / 10} mi`;
  }
  const minRangeMatch = spec.match(/^(\d+)-(\d+)\s*min$/);
  if (minRangeMatch && !nonRunning.includes(cat)) {
    const lo = Math.round(parseFloat(minRangeMatch[1]) / minPerMile * 10) / 10;
    const hi = Math.round(parseFloat(minRangeMatch[2]) / minPerMile * 10) / 10;
    return `~${lo}-${hi} mi`;
  }
  return null;
};

const parseWuCd = (t) => {
  const d = getWorkoutDef(t);
  if (!d?.def) return null;
  let wu = null, cd = null, wuTime = null, cdTime = null;
  for (const line of d.def) {
    const wm1 = line.match(/Warm-up:\s*([\d.]+)\s*mi/);
    const cm1 = line.match(/Cool-down:\s*([\d.]+)\s*mi/);
    const wm2 = line.match(/warm.up\s*\(~?([\d.]+)\s*mi\)/i);
    const cm2 = line.match(/cool.down\s*\(~?([\d.]+)\s*mi\)/i);
    const cm3 = line.match(/strides.*\(~?([\d.]+)\s*mi\)/i);
    if (wm1) wu = wm1[1];
    if (cm1) cd = cm1[1];
    if (!wu && wm2) { wu = wm2[1]; const tm = line.match(/^([\d]+-[\d]+|[\d]+)\s*min\b/i); if (tm) wuTime = tm[1]+" min"; }
    if (!cd && cm2) { cd = cm2[1]; const tm = line.match(/^([\d]+-[\d]+|[\d]+)\s*min\b/i); if (tm) cdTime = tm[1]+" min"; }
    if (!cd && cm3) { cd = cm3[1]; cdTime = "strides"; }
    const wm3 = line.match(/^(\d+(?:-\d+)?)\s*min\b.*warm[-\s]?up/i);
    const cm4 = line.match(/^(\d+(?:-\d+)?)\s*min\b.*cool[-\s]?down/i);
    if (!wu && !wuTime && wm3) wuTime = wm3[1] + " min";
    if (!cd && !cdTime && cm4) cdTime = cm4[1] + " min";
  }
  return (wu || cd || wuTime || cdTime) ? {wu, cd, wuTime, cdTime} : null;
};

const Pill = ({t, opt, cellId, activeId, onClickCell, url, name, b4=83}) => {
  if (!t) return null;
  const [bg0,fg] = getColor(t);
  const isActive = activeId===cellId;
  const [cat,spec] = pillLabel(t);
  const optStripe = opt ? `repeating-linear-gradient(45deg,${bg0},${bg0} 3px,${fg}33 3px,${fg}33 7px)` : bg0;
  const wucd = parseWuCd(t);
  const handleClick = onClickCell ? (e)=>{e.stopPropagation();onClickCell(t,cellId,e,url,name);} : undefined;
  const mpm = catMinPerMile(cat, b4);
  const aeMinPerMile = catMinPerMile("Easy / AE", b4);

  if (wucd) {
    const wuMi = wucd.wu ? parseFloat(wucd.wu) : wucd.wuTime ? Math.round(parseInt(wucd.wuTime) / aeMinPerMile * 4) / 4 : null;
    const cdMi = wucd.cd ? parseFloat(wucd.cd) : wucd.cdTime && wucd.cdTime !== "strides" ? Math.round(parseInt(wucd.cdTime) / aeMinPerMile * 4) / 4 : null;
    return (
      <span onClick={handleClick} className={onClickCell?"pill-btn":""}
        style={{display:"inline-grid",gridTemplateColumns:"auto 1fr",borderRadius:8,fontSize:10,fontWeight:500,
          marginBottom:2,cursor:onClickCell?"pointer":"default",
          outline:isActive?`2px solid ${isHexDark(bg0)?bg0:fg}`:"none",
          border:`1px solid ${isHexDark(bg0)?bg0:fg}55`,overflow:"hidden"}}>
        {(wucd.wu || wucd.wuTime) && <>
          <span style={{background:bg0,color:fg,padding:"2px 5px",opacity:0.6,fontSize:9,display:"flex",alignItems:"center",borderBottom:`1px solid ${fg}22`}}>WU</span>
          <span style={{background:"#fff",color:isHexDark(bg0)?bg0:fg,padding:"2px 5px",fontWeight:600,fontSize:9,display:"flex",alignItems:"center",gap:3,borderLeft:`1px solid ${fg}33`,borderBottom:`1px solid ${fg}22`}}>{wucd.wuTime ?? `~${Math.round(wuMi*aeMinPerMile)} min`} {wuMi && <span style={{fontWeight:400,opacity:0.5}}>({wuMi} mi)</span>}</span>
        </>}
        <span style={{background:optStripe,color:fg,padding:"2px 5px",opacity:1,display:"flex",alignItems:"center"}}>{cat}</span>
        <span style={{background:"#fff",color:isHexDark(bg0)?bg0:fg,padding:"2px 5px",fontWeight:600,display:"flex",alignItems:"center",gap:3,lineHeight:1.4,borderLeft:`1px solid ${fg}33`}}>{spec}{name&&<span style={{fontWeight:400,opacity:0.65}}>· {name}</span>}{getSpecEstimate(cat,spec,mpm)&&<span style={{fontWeight:400,opacity:0.5}}>({getSpecEstimate(cat,spec,mpm)})</span>}</span>
        {(wucd.cd || wucd.cdTime) && <>
          <span style={{background:bg0,color:fg,padding:"2px 5px",opacity:0.6,fontSize:9,display:"flex",alignItems:"center",borderTop:`1px solid ${fg}22`}}>CD</span>
          <span style={{background:"#fff",color:isHexDark(bg0)?bg0:fg,padding:"2px 5px",fontWeight:600,fontSize:9,display:"flex",alignItems:"center",gap:3,borderLeft:`1px solid ${fg}33`,borderTop:`1px solid ${fg}22`}}>{wucd.cdTime ?? `~${Math.round(cdMi*aeMinPerMile)} min`} {cdMi && <span style={{fontWeight:400,opacity:0.5}}>({cdMi} mi)</span>}</span>
        </>}
      </span>
    );
  }

  return (
    <span onClick={handleClick} className={onClickCell?"pill-btn":""}
      style={{display:"inline-flex",alignItems:"stretch",borderRadius:8,fontSize:10,fontWeight:500,
        marginBottom:2,lineHeight:1.4,cursor:onClickCell?"pointer":"default",
        outline:isActive?`2px solid ${fg}`:"none",
        border:`1px solid ${isHexDark(bg0)?bg0:fg}55`,overflow:"hidden",pointerEvents:"auto"}}>
      <span style={{background:optStripe,color:fg,padding:"2px 5px",opacity:0.85,pointerEvents:"none",display:"flex",alignItems:"center"}}>{cat}</span>
      {spec && <span style={{background:"#fff",color:isHexDark(bg0)?bg0:fg,padding:"2px 5px",fontWeight:600,pointerEvents:"none",display:"flex",alignItems:"center",gap:3,borderLeft:`1px solid ${isHexDark(bg0)?bg0:fg}33`}}>{spec}{name&&<span style={{fontWeight:400,opacity:0.65}}>· {name}</span>}{getSpecEstimate(cat,spec,mpm)&&<span style={{fontWeight:400,opacity:0.5}}>({getSpecEstimate(cat,spec,mpm)})</span>}</span>}
    </span>
  );
};

const CheckRow = ({cKey, pill, opt, label, checked, onToggle, activeId, onClickCell, url, name, b4=83}) => {
  const done = checked[cKey];
  const isSpecial = (typeof label==="string"&&label.startsWith("Prehab"))||label==="Yoga"||label==="Recovery Tools"||label==="FAKH S1"||label==="FAKH S2"||label==="FAKH S3"||label==="MWF S"||(typeof label==="string"&&label.startsWith("RR"));
  return (
    <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:2}}>
      <span onClick={()=>onToggle(cKey)} style={{cursor:"pointer",fontSize:12,color:done?"#1D9E75":"#ccc",flexShrink:0,userSelect:"none"}}>{done?"✓":"○"}</span>
      <div style={{opacity:done?0.4:1,textDecoration:done?"line-through":"none"}}>
        {pill
          ? <Pill t={pill} opt={opt} cellId={cKey} activeId={activeId} onClickCell={onClickCell} url={url} name={name} b4={b4}/>
          : isSpecial
            ? <Pill t={label} cellId={cKey} activeId={activeId} onClickCell={onClickCell} b4={b4}/>
            : <span style={{fontSize:10,color:done?"#1D9E75":"#aaa"}}>{label}</span>
        }
      </div>
    </div>
  );
};

const precisionByWeek = [
  "RR Prec 1","RR Prec 3","RR Prec 5","RR Prec 7",
  "RR Prec 2","RR Prec 4","RR Prec 6","RR Prec 1",
  "RR Prec 3","RR Prec 5","RR Prec 7","RR Prec 2",
  "RR Prec 4","RR Prec 6","RR Prec 1","RR Prec 3",
];
const precisionFriByWeek = [
  "RR Prec 2","RR Prec 4","RR Prec 6","RR Prec 1",
  "RR Prec 3","RR Prec 5","RR Prec 7","RR Prec 2",
  "RR Prec 4","RR Prec 6","RR Prec 1","RR Prec 3",
  "RR Prec 5","RR Prec 7","RR Prec 2","RR Prec 4",
];
const perfByWeek = [
  "RR Perf 8","RR Perf 9","RR Perf 10","RR Perf 11","RR Perf 8",
  "RR Perf 9","RR Perf 10","RR Perf 11","RR Perf 8","RR Perf 9",
  "RR Perf 10","RR Perf 11","RR Perf 8","RR Perf 9","RR Perf 10",
  "RR Perf 11",
];
const getStrengthLabel = (globalWeekIndex, dayIndex) => {
  const wi = globalWeekIndex % 16;
  if (dayIndex === 0) return precisionByWeek[wi] || "RR Prec 1";
  if (dayIndex === 4) return precisionFriByWeek[wi] || "RR Prec 2";
  if (dayIndex === 2) return perfByWeek[wi] || "RR Perf 8";
  if (dayIndex === 1) return "FAKH S1";
  if (dayIndex === 3) return "FAKH S2";
  if (dayIndex === 5) return "FAKH S3";
  return null;
};

const getWeekKeys = (b, r, ri, blockOffset) => {
  const keys = [];
  r.days.forEach((d, di) => {
    const stLabel = getStrengthLabel(blockOffset + ri, di);
    if (d.am) keys.push(`${b.title}-${ri}-${di}-am`);
    if (d.pm !== "OFF" && !d.noExtras && stLabel) keys.push(`${b.title}-${ri}-${di}-st`);
    if (d.pm !== "OFF" && !d.noExtras) keys.push(`${b.title}-${ri}-${di}-pp`);
    if (d.pm !== "OFF" && !d.noExtras) keys.push(`${b.title}-${ri}-${di}-pr`);
    keys.push(`${b.title}-${ri}-${di}-pm`);
    if (d.pm !== "OFF" && !d.noExtras) keys.push(`${b.title}-${ri}-${di}-sc`);
    if (d.pm !== "OFF" && !d.noExtras) keys.push(`${b.title}-${ri}-${di}-sy`);
    if (d.pm !== "OFF" && !d.noExtras) keys.push(`${b.title}-${ri}-${di}-ph`);
  });
  return keys;
};

const WEEK1_START = new Date(2026, 2, 23);
const today = new Date();
today.setHours(0,0,0,0);

const getWeekStart = (weekIndex) => {
  const d = new Date(WEEK1_START);
  d.setDate(d.getDate() + weekIndex * 7);
  return d;
};

const formatDateRange = (weekStart) => {
  const end = new Date(weekStart);
  end.setDate(end.getDate() + 6);
  const mo = (d) => d.toLocaleDateString("en-US",{month:"short"});
  const da = (d) => d.getDate();
  return mo(weekStart)===mo(end)
    ? `${mo(weekStart)} ${da(weekStart)}–${da(end)}`
    : `${mo(weekStart)} ${da(weekStart)} – ${mo(end)} ${da(end)}`;
};

const getTodayColIndex = (weekStart) => {
  const diff = Math.round((today - weekStart) / 86400000);
  return (diff >= 0 && diff <= 6) ? diff : -1;
};

const DayMileage = ({mi, runningTotal, goal, pct}) => {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={()=>setHovered(true)}
      onMouseLeave={()=>setHovered(false)}
      style={{position:"absolute",bottom:4,right:6,cursor:"default",userSelect:"none"}}>
      {hovered && pct !== null
        ? <div style={{fontSize:10,color:"#7F77DD",fontWeight:700,lineHeight:1.3}}>{pct}% of week</div>
        : <div style={{fontSize:10,color:"#999",fontWeight:700,lineHeight:1.3}}>{mi} mi</div>
      }
      {!isNaN(goal) && (
        <div style={{fontSize:9,fontWeight:500,lineHeight:1.3,
          color: runningTotal >= goal ? "#1D9E75" : "#ccc"}}>
          {runningTotal}/{goal}
        </div>
      )}
    </div>
  );
};

const getDayMiles = (pm, am, b4=83) => {
  const extract = (key) => {
    if (!key || key === "OFF") return 0;
    if ((key.startsWith("AE") || key.startsWith("AM")) && key.includes("min")) {
      const mins = parseFloat(key.match(/(\d+)\s*min/)?.[1] || 0);
      const cat = key.startsWith("AM") ? "AM run" : "Easy / AE";
      return Math.round(mins / catMinPerMile(cat, b4) * 4) / 4;
    }
    const m = key.match(/(\d+\.?\d*)mi$/) || key.match(/(\d+\.?\d*)\s*mi\b/);
    if (m) return parseFloat(m[1]);
    // Generic Tempo: 25 min WU (AE) + X min AE→MP + strides (~0.37 mi)
    const tempoM = key.match(/^Tempo\s+(\d+)\s*min$/);
    if (tempoM) {
      const wuMi = 25 / catMinPerMile("Easy / AE", b4);
      const tempoMi = parseFloat(tempoM[1]) / catMinPerMile("Tempo", b4);
      return Math.round((wuMi + tempoMi + 0.37) * 4) / 4;
    }
    // Generic Hills: 25 min WU + N×300m + 15 min CD
    const hillsM = key.match(/^Hills\s+(\d+)x300/);
    if (hillsM) {
      const n = parseInt(hillsM[1]);
      const wuMi = 25 / catMinPerMile("Easy / AE", b4);
      const cdMi = 15 / catMinPerMile("Easy / AE", b4);
      return Math.round((wuMi + n * 300 / 1609.34 + cdMi) * 4) / 4;
    }
    // Generic Fartlek: 25 min WU + N×Y min ON + N×Y min OFF (AE) + 15 min CD
    const fartlekM = key.match(/^Fartlek\s+(\d+)x(\d+)\s*min$/);
    if (fartlekM) {
      const reps = parseInt(fartlekM[1]), dur = parseInt(fartlekM[2]);
      const wuMi = 25 / catMinPerMile("Easy / AE", b4);
      const cdMi = 15 / catMinPerMile("Easy / AE", b4);
      const onMi = (reps * dur) / catMinPerMile("Fartlek", b4);
      const offMi = (reps * dur) / catMinPerMile("Easy / AE", b4);
      return Math.round((wuMi + onMi + offMi + cdMi) * 4) / 4;
    }
    // Generic Speed maint.: 25 min AE WU + 2400m + 15 min CD
    if (key === "Speed maint.") {
      const wuMi = 25 / catMinPerMile("Easy / AE", b4);
      const cdMi = 15 / catMinPerMile("Recovery", b4);
      return Math.round((wuMi + 1.5 + cdMi) * 4) / 4;
    }
    if (key.startsWith("Race")) {
      const raceMi = key.includes("10k") ? 6.2 : key.includes("5k") ? 3.1 : (key.includes("mile")||key.includes("1mi")) ? 1.0 : 3.1;
      const wuMi = 20 / catMinPerMile("Easy / AE", b4);
      const cdMi = 10 / catMinPerMile("Recovery", b4);
      return Math.round((wuMi + raceMi + cdMi) * 4) / 4;
    }
    return 0;
  };
  return Math.round((extract(pm) + extract(am)) * 4) / 4;
};

const WeekTable = ({blocks, activeId, onClickCell, checked, onToggle, onBulkToggle, weekOffset=0, b4=83}) => {
  const [collapsed, setCollapsed] = useState(() => {
    const todayWeek = Math.floor((today - WEEK1_START) / (7 * 86400000));
    let wi = weekOffset;
    return Object.fromEntries(blocks.map(b => {
      const start = wi;
      wi += b.rows.length;
      const isCurrent = todayWeek >= start && todayWeek < wi;
      return [b.title, !isCurrent];
    }));
  });
  const toggle = (title) => setCollapsed(prev=>({...prev,[title]:!prev[title]}));

  let globalWeekIndex = weekOffset;
  const blockWeekOffsets = blocks.map(b => {
    const offset = globalWeekIndex;
    globalWeekIndex += b.rows.length;
    return offset;
  });

  return blocks.map((b, bi)=>{
    const isCollapsed = collapsed[b.title];
    const blockOffset = blockWeekOffsets[bi];
    return (
      <div key={b.title} style={{marginBottom:16,border:"1px solid #eee",borderRadius:8,overflow:"hidden"}}>
        <div onClick={()=>toggle(b.title)} className="block-header"
          style={{display:"flex",justifyContent:"space-between",alignItems:"center",
            padding:"8px 12px",cursor:"pointer",background:"#fafafa",
            borderBottom:isCollapsed?"none":"1px solid #eee",userSelect:"none"}}>
          <span style={{fontWeight:600,fontSize:13}}>{b.title}</span>
          <span style={{fontSize:12,color:"#aaa",marginLeft:8}}>{isCollapsed ? "▶" : "▼"}</span>
        </div>
        {!isCollapsed && (
          <div style={{overflowX:"auto",padding:"8px 0"}}>
            <table style={{borderCollapse:"collapse",fontSize:11,width:"100%"}}>
              <thead><tr>{["Wk",...dayNames,"Total"].map(h=><th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {b.rows.map((r,ri)=>{
                  const weekStart = getWeekStart(blockOffset + ri);
                  const todayCol = getTodayColIndex(weekStart);
                  const dateRange = formatDateRange(weekStart);
                  const weekKeys = getWeekKeys(b, r, ri, blockOffset);
                  const weekAllChecked = weekKeys.length > 0 && weekKeys.every(k => checked[k]);
                  return (
                    <tr key={ri} style={{background:r.cut?"#fafafa":"transparent"}}>
                      <td style={{...td,whiteSpace:"nowrap",color:r.cut?"#aaa":"inherit",fontWeight:500}}>
                        <div>{r.wk}</div>
                        <div style={{fontSize:9,color:"#bbb",fontWeight:400,marginTop:1}}>{dateRange}</div>
                        <div style={{marginTop:5,display:"flex",alignItems:"center",gap:4}}>
                          <input type="checkbox" checked={weekAllChecked} onChange={() => onBulkToggle(weekKeys, !weekAllChecked)} style={{cursor:"pointer",accentColor:"#7F77DD",width:12,height:12}} title="Complete whole week"/>
                          <span style={{fontSize:9,color:"#bbb"}}>all</span>
                        </div>
                      </td>
                      {r.days.map((d,di)=>{
                        const stLabel = getStrengthLabel(blockOffset + ri, di);
                        const isToday = di===todayCol;
                        const cellDate = new Date(weekStart);
                        cellDate.setDate(cellDate.getDate() + di);
                        const isPast = cellDate < today;
                        const dayKeys = [];
                        if (d.am) dayKeys.push(`${b.title}-${ri}-${di}-am`);
                        if (d.pm !== "OFF" && !d.noExtras && stLabel) dayKeys.push(`${b.title}-${ri}-${di}-st`);
                        if (d.pm !== "OFF" && !d.noExtras) dayKeys.push(`${b.title}-${ri}-${di}-pp`,`${b.title}-${ri}-${di}-pr`);
                        dayKeys.push(`${b.title}-${ri}-${di}-pm`);
                        if (d.pm !== "OFF" && !d.noExtras) dayKeys.push(`${b.title}-${ri}-${di}-sc`,`${b.title}-${ri}-${di}-sy`,`${b.title}-${ri}-${di}-ph`);
                        const dayAllChecked = dayKeys.length > 0 && dayKeys.every(k => checked[k]);
                        return (
                          <td key={di} style={{...td,position:"relative",
                            background:isToday?"#f0f7ff":isPast?"#fafafa":undefined,
                            borderTop:isToday?"2px solid #7F77DD":undefined,
                            borderBottom:isToday?"2px solid #7F77DD":"1px solid #f0f0f0",
                            opacity:isPast?0.8:1}}>
                            {dayAllChecked && d.pm !== "OFF" && (
                              <div style={{position:"absolute",inset:0,pointerEvents:"none",overflow:"hidden"}}>
                                <div style={{position:"absolute",top:"50%",left:0,width:"100%",height:2,background:"#1D9E7540",transform:"rotate(45deg)",transformOrigin:"center"}}/>
                                <div style={{position:"absolute",top:"50%",left:0,width:"100%",height:2,background:"#1D9E7540",transform:"rotate(-45deg)",transformOrigin:"center"}}/>
                              </div>
                            )}
                            <div style={{fontSize:9,fontWeight:isToday?600:400,color:isToday?"#7F77DD":"#ccc",marginBottom:3,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                              <input type="checkbox" checked={dayAllChecked} onChange={()=>onBulkToggle(dayKeys,!dayAllChecked)} style={{cursor:"pointer",accentColor:"#7F77DD",width:10,height:10,flexShrink:0}} title="Complete whole day"/>
                              <span>{`${cellDate.getMonth()+1}/${cellDate.getDate()}`}{isToday?" · today":""}</span>
                            </div>
                            {d.am && <CheckRow cKey={`${b.title}-${ri}-${di}-am`} pill={d.am} opt checked={checked} onToggle={onToggle} activeId={activeId} onClickCell={onClickCell} b4={b4}/>}
                            {d.pm !== "OFF" && !d.noExtras && stLabel && <CheckRow cKey={`${b.title}-${ri}-${di}-st`} label={stLabel} checked={checked} onToggle={onToggle} activeId={activeId} onClickCell={onClickCell} b4={b4}/>}
                            {d.pm !== "OFF" && !d.noExtras && <CheckRow cKey={`${b.title}-${ri}-${di}-pp`} pill={((blockOffset+ri)*7+di)%2===0?"Push ups":"Pull ups"} checked={checked} onToggle={onToggle} activeId={activeId} onClickCell={onClickCell} b4={b4}/>}
                            {d.pm !== "OFF" && !d.noExtras && <CheckRow cKey={`${b.title}-${ri}-${di}-pr`} pill={((blockOffset+ri)*7+di)%2===0?"Prehab BL":"Prehab TL"} checked={checked} onToggle={onToggle} activeId={activeId} onClickCell={onClickCell} b4={b4}/>}
                            <CheckRow cKey={`${b.title}-${ri}-${di}-pm`} pill={d.pm} url={d.url} name={d.name} checked={checked} onToggle={onToggle} activeId={activeId} onClickCell={onClickCell} b4={b4}/>
                            {d.pm !== "OFF" && !d.noExtras && <CheckRow cKey={`${b.title}-${ri}-${di}-sc`} pill="Strength Core" checked={checked} onToggle={onToggle} activeId={activeId} onClickCell={onClickCell} b4={b4}/>}
                            {d.pm !== "OFF" && !d.noExtras && <CheckRow cKey={`${b.title}-${ri}-${di}-sy`} label="Yoga" checked={checked} onToggle={onToggle} activeId={activeId} onClickCell={onClickCell} b4={b4}/>}
                            {d.pm !== "OFF" && !d.noExtras && <CheckRow cKey={`${b.title}-${ri}-${di}-ph`} label="Recovery Tools" checked={checked} onToggle={onToggle} activeId={activeId} onClickCell={onClickCell} b4={b4}/>}
                            {(() => {
                              const mi = getDayMiles(d.pm, d.am, b4);
                              if (mi <= 0) return null;
                              const runningTotal = Math.round(r.days.slice(0, di+1).reduce((sum, day) => sum + getDayMiles(day.pm, day.am, b4), 0) * 4) / 4;
                              const goal = parseFloat(r.total);
                              const pct = !isNaN(goal) && goal > 0 ? Math.round(mi / goal * 100) : null;
                              return (
                                <DayMileage mi={mi} runningTotal={runningTotal} goal={goal} pct={pct} />
                              );
                            })()}
                          </td>
                        );
                      })}
                      <td style={{...td,fontWeight:700,whiteSpace:"nowrap",textAlign:"center",verticalAlign:"middle",fontSize:15,opacity:weekAllChecked?0.35:1,textDecoration:weekAllChecked?"line-through":"none",color:weekAllChecked?"#1D9E75":undefined}}>{r.total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  });
};

const modules = [
  {group:"shared",label:"AE run",bg:"#E1F5EE",color:"#085041",def:["Start at recovery pace and run for 30-120+ minutes.","Let the pace pick up naturally to roughly 70-80% of 5k fitness by the end — finishing at a decent clip without really forcing the issue.","Can be pretty brisk at points when in shape. Run on dirt or hills where possible."]},
  {group:"shared",label:"Mid-week run",bg:"#C0DD97",color:"#27500A",def:["15% of weekly mileage as a single run - at 65 mi/week that is roughly 10 mi.","Run in the hills on dirt where possible.","Start at recovery pace, last portion can pick up to AE pace naturally."]},
  {group:"shared",label:"Long run",bg:"#EAF3DE",color:"#27500A",def:["20-25% of weekly mileage as a single easy run on Sunday.","Start at recovery pace and keep it easy throughout - this is not a workout.","The most important session of the week. Do not skip it."]},
  {group:"shared",label:"Recovery",bg:"#F1EFE8",color:"#444441",def:["20-45 min of slow, easy jogging. No faster than 65% of 5k pace at any point.","The goal is to flush out fatigue - not to add fitness.","Can substitute with a hike, swim, or bike if legs are very tired."]},
  {group:"phase1",label:"Tempo run",bg:"#FAC775",color:"#412402",def:["25-30 min easy run straight into the tempo portion - no break between.","Run 15-35 min at tempo effort. Comfortably hard - half marathon effort.","Finish with 4-6 x 100m light strides on grass.","Duration builds from 20 min in week 1 up to 35 min by week 15."]},
  {group:"phase1",label:"Hill reps",bg:"#EEEDFE",color:"#3C3489",def:["25-30 min easy warm-up.","Form reps: uphill at tempo/10k effort. Focus on: tall posture, hips forward, feet landing under center of gravity, good arm action, strong/quick push-off, quick turnover. Jog down recovery.","Mod reps (blocks 3-4): same hill at 3k/5k effort, not pace. Alternating with form reps.","15 min easy cool-down."]},
  {group:"phase1",label:"Fartlek",bg:"#FAEEDA",color:"#633806",def:["25-30 min easy warm-up.","Off recoveries at solid AE pace — not jogging. On surges are a burst off that strong aerobic base.","The goal is to surge consistently off a 20-50 min AE paced run — much harder and more beneficial than running too hard on efforts with an easy jog recovery.","10x60s early, building to 6x3 min by end of phase.","15 min easy cool-down."]},
  {group:"phase1",label:"Speed maint.",bg:"#FAECE7",color:"#712B13",def:["25-30 min AE run.","2400m of stride the straights/jog the turns — first few at 3k effort, middle at 1500, last 1-2 at 800 effort. All un-timed.","Focus on good form, turnover, push-off. Relaxed speed only — never straining.","15-20 min easy cool-down."]},
  {group:"phase1",label:"Intervals",bg:"#F4C0D1",color:"#72243E",def:["25-30 min warm-up, then 6 strides: 2 at 3k, 2 at 1500, 2 at 800 effort.","Reps at 3k effort — e.g. 2x(3-4x300) or 2x(4-5x200). 100m jog between reps, 400m jog between sets.","No track — run on grass or dirt. 15-20 min easy cool-down."]},
  {group:"phase2",label:"Speed development",bg:"#FAECE7",color:"#712B13",def:["25-30 min AE warm-up.","1200m stride the straights/jog the turns: 2 at 3k, 2 at 1500, 2 at 800 pace.","3-4 x 100m relaxed accelerations, building to best relaxed top-end speed in last 10m. Walk back recovery.","4-8 x 30m at best relaxed top-end speed. Walk back recovery.","Focus on great form, turnover, push-off. 15-20 min easy cool-down."]},
  {group:"phase2",label:"800-specific",bg:"#F4C0D1",color:"#72243E",def:["25-30 min AE warm-up.","1200m stride the straights/jog the turns: 2 at 3k, 2 at 1500, 2 at 800 pace.","150m reps at 800 effort with 250m jog recovery. In spikes if possible.","Maintain pre-set 800m workout volumes. 15-20 min easy cool-down. Done every other week."]},
  {group:"phase2",label:"1500m pace",bg:"#F4C0D1",color:"#72243E",def:["25-30 min warm-up + 4-6 strides (3k, 1500, 800 effort).","4 x (4-6 x 200) or 4 x (2 x 300) at 1500 effort. 100m jog between reps, 400m jog between sets.","Maintain pre-set 1500m workout volumes. 15-20 min easy cool-down."]},
  {group:"phase2",label:"3k/5k pace",bg:"#FAEEDA",color:"#633806",def:["25-30 min warm-up + 4-6 strides (3k, 1500, 800 effort).","Option A: 8-16 x 400m at 5k pace with 200m jog recovery.","Option B: 6-8 x 800m at 5k pace with 200m jog recovery.","Maintain pre-set 5k workout volumes. 15-20 min easy cool-down. Done every other week."]},
  {group:"phase2",label:"Tempo with bookends",bg:"#FAC775",color:"#412402",def:["25-30 min warm-up + 4-6 strides (3k, 1500, 800 effort).","2-4 x 400m at 10k pace, straight into 20-50 min at tempo effort, straight into 2-4 x 400m at 10k pace.","2-4 x 150-200m finishes following.","Maintain pre-set tempo workout volumes. 15-20 min easy cool-down. Done every other week."]},
  {group:"shared",label:"Strength",bg:"#FFF3E0",color:"#854F0B",def:["Precision circuits (Mon/Fri) and Performance lifts (Wed). See Prehab for the pre-run bone/tendon loading done before each session."],rrWorkouts:[
    {section:"Precision (Mon/Fri) — 15-20 min · all season · rotate 1 to 7",items:[
      {name:"Prec 1 — Core Circuit · 3 rounds · no equipment",exercises:["Pigeon Hip Extension x10 each side","Donkey Taps x20 each leg alternating","Tippy Twist x8 each side","Frog Bridge x20","Bear Walk x30 steps forward and backward","Lateral Hurdle Hop x20 hops","Burpees x10"]},
      {name:"Prec 2 — Hip Circuit · 2 rounds · no equipment",exercises:["Twisted Warrior x10 each leg","Butt Squats x20 each side","Pigeon Hip Extension x10 each side","Glute Rainbow x10 each side","Standing Hip Circles x5 each side","Tippy Twist x8 each side","Frog Bridge x25","Lateral Hurdle Hop x20 hops"]},
      {name:"Prec 3 — Band Circuit · resistance band",exercises:["Warm-up: Banded Arm Circles x10, Pull-Aparts x20","3 rounds: Long Arm Band Squat x10 each side","3 rounds: Banded Hip Twist x10 each side","3 rounds: Bear Walk x30 steps","3 rounds: Band Arm Flies x10 each side","3 rounds: Thread the Needle Plank x20 each side","Cool-down: Banded Arm Circles x10, Pull-Aparts x20"]},
      {name:"Prec 4 — Sling Circuit · 2 rounds · suspension trainer",exercises:["Sling Adductor x8 each side","Sling Abductor x8 each side","Rotisserie x8 each side","Reach Out x8","Sling Push-Ups x8","Sling Back Lunge x8 each side","Sling Row x8","Sling Pistol Squat x8 each side"]},
      {name:"Prec 5 — Ball Circuit · 2 rounds · Swiss ball",exercises:["Twisted Warrior x10 each leg","Ball Bridge Twist x20","Donkey Taps x10 each leg alternating","Super Swiss Side Plank x10 each side","Swiss Ball Tuck Twist x10 each side","Tippy Twist x10 each leg","Push-Ups x10 (feet on Swiss ball)"]},
      {name:"Prec 6 — MOBO Circuit · MOBO board + resistance band",exercises:["Foot Rocks x20 each foot","Foot Band Twist x30","Star Squats x2 sets of 5 each leg","Everted Pace Rock x3 min each leg","Banded Foot Rocks x20 each foot"]},
      {name:"Prec 7 — Hip Runs · 30-45 min · resistance band",exercises:["0.5 mi easy + Hip Series (Kneeling Banded Deadlift x10, Band Drive Thru x8ea, Banded Hip Drag x8ea, Twisted Warrior x8ea)","0.25 mi easy — Hip Series","0.25 mi to 80% — Hip Series","0.25 mi to 80% — Hip Series","1 mi easy with 6x10s surges — Hip Series","1 mi easy with 6x10s surges — Hip Series"]},
    ]},
    {section:"Performance Strength (Wed) — 45 min · rotate 8 to 11, Perf 16 on cutback weeks",items:[
      {name:"Perf 8 — Performance Prep · gym required",exercises:["Warm-up: Banded Arm Circles x20, Pull-Aparts x20, Overhead Carry x1 min, Clean or Snatch x10, Single-Leg Deadlift with Dowel x15ea, Kettlebell Squat x20","Landmine Single-Leg Deadlift x3-8 each side","Squat x5","Kettlebell Swing x12","Suitcase Carry x4x30sec (2 each side, 45sec rest)"]},
      {name:"Perf 9 — Single-Leg Focus · gym required",exercises:["Medball Twist x80","Super Swiss Side Plank x25ea","Long Arm Band Squat x20ea","Archer Press Bridge x2x8","Landmine Single-Leg Deadlift x3x8 each side","Split Squat x3x8 each side","Hip Thrust x3x8","Waiter Carry x2x30sec each side"]},
      {name:"Perf 10 — Horizontal Force · gym required",exercises:["Warm-up: Long Arm Band Squat x20ea, Thread the Needle Plank x20ea, Archer Press Bridge x2x6ea, Split Box Jump x10ea","Romanian Deadlift x3-6","Kettlebell Swing x3-6","Hip Thrust x3-6","Farmer Carry x3x40sec walks"]},
      {name:"Perf 11 — Vertical Force · gym required",exercises:["Warm-up: Rotisserie x6ea, Reach Out x20, Hang Spine Twist x40, Plyometric Jump x1x6","Squat x4-6","Banded Tippy Bird x3x10 each leg","Box Squat Jump x4-6","Farmer Carry x3x40sec walks"]},
      {name:"Perf 16 — Powerball · cutback weeks · medicine ball",exercises:["0.5 mi easy + Medball Twist x40","3 sets: Medball Twist N Toss x3-8 throws","3 sets: Medball Triple Bound x2-3 reps","3 sets: Medball Acceleration Sprint x5x2 min","3 sets: Medball Push Press x3-5 throws","3 sets: Medball Granny Toss x5 throws"]},
    ]},
    {section:"FAKH Protocol (Tue/Thu/Sat) — ~20-30 min · mini band + dumbbells/kettlebells",items:[
      {name:"FAKH S1",exercises:["2 rounds: 3-way calf raise x10 per direction, Tib raise x15","3 rounds: Lateral band walks x1 min (4 steps R, 4 steps L), Single leg RDL to knee drive x8 per leg","3 rounds: Isometric heel floating split squat x30 sec per leg, Single leg slider curl x12 per leg","3 rounds: Single leg grid jump x30 sec per leg, Deep squat hold x45 sec"]},
      {name:"FAKH S2",exercises:["2 rounds: Toe walk forward and reverse x1 min, Heel walks forward and reverse x1 min","3 rounds: Banded clamshells x12 per side, B-stance dumbbell RDL x10 per leg","3 rounds: Eccentric rear elevated split squat x10 per leg (3 sec descent, 1 sec pause), Jane Fonda complex x8 per movement per leg","3 rounds: Depth drops with hold x10, Pistol box squats x8 per leg"]},
      {name:"FAKH S3",exercises:["2 rounds: Lateral toe walk x1 min (4-6 steps each direction), Deficit tib raise x12","3 rounds: Glute medius isometric wall lean x20-30 sec per side, Tempo cyclist goblet squat x12 (3 sec descent, 1 sec pause, fast ascent)","3 rounds: Mastodon complex x8 per leg per movement, Toe elevated RDL x12","3 rounds: Pogo jumps x15, Dumbbell L-sit over x10 per side"]},
    ]},
  ]},
  {group:"shared",label:"Yoga",bg:"#FBEAF0",color:"#993556",def:["20-30 min session — ideally after the main run while muscles are warm.","Focus on runner-specific tightness: hip flexors, hamstrings, calves, glutes, and lower back.","Hold each pose 45-90 seconds. Breathe slowly and let the stretch deepen — do not force range of motion."]},
  {group:"shared",label:"Recovery Tools",bg:"#E6F1FB",color:"#185FA5",def:["10 min total — 1-2 minutes per muscle group. Quality over quantity.","Foam roller: slow passes over quads, hamstrings, calves, glutes, and IT band. Pause on tender spots.","Massage gun: target sore or tight areas at a moderate speed. Avoid bony areas and tendons."]},
];

const raceDistances = [
  {label:"100m",          m:100},
  {label:"200m",          m:200},
  {label:"400m",          m:400},
  {label:"800m",          m:800},
  {label:"1000m",         m:1000},
  {label:"1500m",         m:1500},
  {label:"1600m",         m:1600},
  {label:"1 mile",        m:1609.344},
  {label:"2000m",         m:2000},
  {label:"3000m",         m:3000},
  {label:"2 miles",       m:3218.688},
  {label:"5000m",         m:5000},
  {label:"10000m",        m:10000},
  {label:"Half marathon", m:21097.5},
  {label:"Marathon",      m:42195},
];

const splitDistances = [
  {label:"100m",          m:100},
  {label:"200m",          m:200},
  {label:"300m",          m:300},
  {label:"400m",          m:400},
  {label:"600m",          m:600},
  {label:"800m",          m:800},
  {label:"1000m",         m:1000},
  {label:"1200m",         m:1200},
  {label:"1500m",         m:1500},
  {label:"1600m",         m:1600},
  {label:"1 mile",        m:1609.344},
  {label:"2000m",         m:2000},
  {label:"3000m",         m:3000},
  {label:"2 miles",       m:3218.688},
  {label:"5000m",         m:5000},
  {label:"10000m",        m:10000},
  {label:"Half marathon", m:21097.5},
  {label:"Marathon",      m:42195},
];

const fmtTime = (sec) => {
  if (!isFinite(sec) || sec <= 0) return "—";
  if (sec >= 3600) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.round(sec % 60);
    return `${h}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
  }
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  const dec = sec < 600 ? 1 : 0;
  if (m === 0) return s.toFixed(1) + "s";
  return `${m}:${(s < 10 ? "0" : "") + s.toFixed(dec)}`;
};

const saveData = ({ checked, baselineMile }) => {
  try { localStorage.setItem("training-checked", JSON.stringify(checked)); } catch {}
  try { localStorage.setItem("training-baseline-mile", baselineMile); } catch {}
  fetch('/api/data', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ checked, baselineMile }) }).catch(() => {});
};

export default function App() {
  const [active, setActive] = useState("overview");
  const [popup, setPopup] = useState(null);
  const [checked, setChecked] = useState({});
  const [openModules, setOpenModules] = useState({});
  const [baselineMile, setBaselineMile] = useState(() => localStorage.getItem("training-baseline-mile") || "5:30");
  const [pcHrs, setPcHrs] = useState("0");
  const [pcMin, setPcMin] = useState("3");
  const [pcSec, setPcSec] = useState("45");
  const [pcDist, setPcDist] = useState("1500m");
  const containerRef = useRef(null);
  const loaded = useRef(false);

  useEffect(() => {
    fetch('/api/data')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => {
        if (data.baselineMile) setBaselineMile(data.baselineMile);
        if (data.checked && Object.keys(data.checked).length > 0) {
          setChecked(data.checked);
        } else {
          // first run with server — migrate from localStorage
          try {
            const raw = localStorage.getItem("training-checked");
            if (raw) {
              const local = JSON.parse(raw);
              setChecked(local);
              saveData({ checked: local, baselineMile: data.baselineMile || localStorage.getItem("training-baseline-mile") || "5:30" });
            }
          } catch {}
        }
      })
      .catch(() => {
        // server not running — fall back to localStorage
        try { const raw = localStorage.getItem("training-checked"); if (raw) setChecked(JSON.parse(raw)); } catch {}
      })
      .finally(() => { loaded.current = true; });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    saveData({ checked, baselineMile });
  }, [baselineMile]);

  const b4 = (() => {
    const [m="5",s="30"] = baselineMile.split(":");
    const total = parseInt(m||5)*60 + parseInt((s||"30").padEnd(2,"0").slice(0,2));
    return Math.round((isNaN(total)||total<=0?330:total) / 4);
  })();
  const step = b4 / 15;                        // Rubio: step scales with pace (4 sec @ 4:00 mile, 5 sec @ 5:00, 6 sec @ 6:00)
  const pp  = (off) => Math.round(b4 + off);
  const pSec  = (off) => `~${pp(off)} sec`;
  const pMile = (off) => { const t=pp(off)*4; return `~${Math.floor(t/60)}:${String(Math.round(t%60)).padStart(2,"0")}/mi`; };

  const getLiveDef = useCallback((t) => {
    const raw = getWorkoutDef(t);
    if (!raw) return null;
    if (!raw.def) return raw;
    const fixDef = (def) => def.map(s =>
      s.replace(/~7:30\/mi/g, pMile(5*step))
       .replace(/~6:18\/mi/g, pMile(2*step))
       .replace(/~8:40\+\/mi/g, `${pp(6*step+11)}+/mi`)
       .replace(/\[3k~100m\]/g, `~${Math.round(pp(2*step)/4)} sec`)
       .replace(/\[1500~100m\]/g, `~${Math.round(pp(0)/4)} sec`)
       .replace(/\[800~100m\]/g, `~${Math.round(pp(-step)/4)} sec`)
    );
    let def = raw.def;
    if (/200.*3k|3k.*200/i.test(t))
      def = def.map(s => s.replace(/~6:18\/mi/g, `~${Math.round(pp(2*step)/2)} sec`));
    else if (/300.*3k|3k.*300/i.test(t))
      def = def.map(s => s.replace(/~6:18\/mi/g, `~${Math.round(pp(2*step)*3/4)} sec`));
    return {...raw, def: fixDef(def)};
  }, [b4]);

  const liveModules = useMemo(() => {
    const fixDef = (def) => def.map(s => s.replace(/~7:30\/mi/g, pMile(5*step)));
    return modules.map(m => m.def ? {...m, def: fixDef(m.def)} : m);
  }, [b4]);

  const toggleCheck = (key) => {
    setChecked(prev => {
      const next = {...prev, [key]: !prev[key]};
      saveData({ checked: next, baselineMile });
      return next;
    });
  };

  const toggleWeekCheck = (keys, value) => {
    setChecked(prev => {
      const next = {...prev};
      keys.forEach(k => { next[k] = value; });
      saveData({ checked: next, baselineMile });
      return next;
    });
  };

  const handleCellClick = (t,cellId,e,url,name) => {
    if (popup?.cellId===cellId){setPopup(null);return;}
    const def = getLiveDef(t);
    if (!def) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cRect = containerRef.current.getBoundingClientRect();
    const left = Math.min(Math.max(0, rect.left-cRect.left), cRect.width-290);
    const top = rect.bottom-cRect.top+containerRef.current.scrollTop+4;
    setPopup({...def,title:t,cellId,left,top,url,name});
  };

  const phaseOrder = overviewPhases.filter(p=>!p.soon).map(p=>p.id);
  const phaseIdx = phaseOrder.indexOf(active);
  const prevPhase = phaseIdx > 0 ? overviewPhases.find(p=>p.id===phaseOrder[phaseIdx-1]) : null;
  const nextPhase = phaseIdx < phaseOrder.length-1 ? overviewPhases.find(p=>p.id===phaseOrder[phaseIdx+1]) : null;

  const PhaseHeader = ({title, subtitle, onBack}) => (<>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:6}}>
      <div onClick={onBack} className="nav-link" style={{cursor:"pointer",display:"inline-flex",alignItems:"center",fontSize:12,color:"#7F77DD",background:"#F0EFFE",border:"1px solid #C4BFEE",borderRadius:6,padding:"4px 10px",fontWeight:600}}>← Overview</div>
      <div style={{display:"flex",gap:6}}>
        {prevPhase && <div onClick={()=>navigate(prevPhase.id)} className="nav-link" style={{cursor:"pointer",display:"inline-flex",alignItems:"center",fontSize:12,color:"#7F77DD",background:"#F0EFFE",border:"1px solid #C4BFEE",borderRadius:6,padding:"4px 10px",fontWeight:600}}>← {prevPhase.label}</div>}
        {nextPhase && <div onClick={()=>navigate(nextPhase.id)} className="nav-link" style={{cursor:"pointer",display:"inline-flex",alignItems:"center",fontSize:12,color:"#7F77DD",background:"#F0EFFE",border:"1px solid #C4BFEE",borderRadius:6,padding:"4px 10px",fontWeight:600}}>{nextPhase.label} →</div>}
      </div>
    </div>
    <div style={{fontWeight:600,fontSize:16,marginBottom:4}}>{title}</div>
    <div style={{color:"#888",fontSize:12,marginBottom:16}}>{subtitle}</div>
    <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:12}}>
      {legend.map(([l,bg,fg])=>(
        <span key={l} style={{background:bg,color:fg,padding:"3px 9px",borderRadius:20,fontSize:11,fontWeight:500}}>{l}</span>
      ))}
      <span style={{background:"repeating-linear-gradient(45deg,#E1F5EE,#E1F5EE 3px,#08504122 3px,#08504122 6px)",color:"#085041",padding:"3px 9px",borderRadius:20,fontSize:11,fontWeight:500}}>Optional (striped)</span>
    </div>
    <div style={{fontSize:11,color:"#aaa",marginBottom:16}}>Cutback weeks shown in gray · Click any pill for details</div>
  </>);

  const navigate = (id) => { setActive(id); setPopup(null); containerRef.current?.scrollTo(0, 0); };
  const goBack = () => navigate("overview");

  const ModuleList = ({filter, group}) => {
    const list = group ? liveModules.filter(m=>m.group===group) : filter ? liveModules.filter(m=>filter.includes(m.label)) : liveModules;
    return list.map(({label,bg,color,def,rrWorkouts})=>{
      const isOpen = openModules[label];
      return (
        <div key={label} style={{marginBottom:8,border:"1px solid #eee",borderRadius:8,overflow:"hidden"}}>
          <div onClick={()=>setOpenModules(prev=>({...prev,[label]:!prev[label]}))} className="block-header"
            style={{display:"flex",justifyContent:"space-between",alignItems:"center",
              padding:"8px 12px",cursor:"pointer",background:"#fafafa",
              borderBottom:isOpen?"1px solid #eee":"none",userSelect:"none"}}>
            <span style={{background:bg,color,padding:"3px 9px",borderRadius:20,fontSize:11,fontWeight:500}}>{label}</span>
            <span style={{fontSize:12,color:"#aaa",marginLeft:8}}>{isOpen ? "▼" : "▶"}</span>
          </div>
          {isOpen && (
            <div style={{padding:"10px 12px"}}>
              {def && <ul style={{margin:"0 0 8px 0",paddingLeft:16,fontSize:11,color:"#555",lineHeight:1.8,listStyleType:"disc"}}>
                {def.map((step,i)=><li key={i}>{step}</li>)}
              </ul>}
              {rrWorkouts && rrWorkouts.map(({section,items})=>(
                <div key={section} style={{marginBottom:14}}>
                  <div style={{fontWeight:600,fontSize:11,color:"#854F0B",marginBottom:6,paddingBottom:4,borderBottom:"1px solid #FFF3E0"}}>{section}</div>
                  {items.map(({name,exercises})=>(
                    <div key={name} style={{marginBottom:8}}>
                      <span style={{background:"#FFF3E0",color:"#854F0B",padding:"2px 8px",borderRadius:8,fontSize:11,fontWeight:600,marginBottom:4,display:"inline-block"}}>{name}</span>
                      <ul style={{margin:"4px 0 0 0",paddingLeft:16,fontSize:11,color:"#555",lineHeight:1.8,listStyleType:"disc"}}>
                        {exercises.map((ex,j)=><li key={j}>{ex}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div ref={containerRef} style={{fontFamily:"sans-serif",fontSize:13,position:"relative"}} onClick={()=>setPopup(null)}>
      <style>{`
        .clickable:hover { filter: brightness(0.94); }
        .clickable-lift:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.12); filter: brightness(0.97); transform: translateY(-1px); transition: all 0.1s; }
        .nav-link:hover { background: #E4DFFE !important; }
        .block-header:hover { background: #f0f0f0 !important; }
        .pill-btn:hover { filter: brightness(0.93); }
      `}</style>
      {popup && (
        <div onClick={e=>e.stopPropagation()} style={{position:"absolute",top:popup.top,left:popup.left,
          background:popup.bg,border:`1.5px solid ${popup.color}`,borderRadius:10,
          padding:"10px 14px",zIndex:1000,width:270,boxShadow:"0 4px 20px rgba(0,0,0,0.15)"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:popup.name?2:6}}>
            <span style={{fontWeight:600,fontSize:12,color:popup.color}}>{popup.title}</span>
            <span onClick={()=>setPopup(null)} style={{cursor:"pointer",fontSize:16,color:popup.color,lineHeight:1,fontWeight:600,marginLeft:8}}>×</span>
          </div>
          {popup.name && <div style={{fontSize:11,color:popup.color,opacity:0.75,marginBottom:6}}>{popup.name}</div>}
          {popup.rounds ? (
            <ul style={{margin:0,paddingLeft:14,fontSize:11,color:popup.color,lineHeight:1.8,listStyleType:"disc"}}>
              {popup.rounds.map(({round,exercises},i)=>(
                <li key={i}>
                  <span style={{fontWeight:600}}>{round}</span>
                  <ul style={{margin:"2px 0",paddingLeft:14,listStyleType:"circle"}}>
                    {exercises.map((ex,j)=><li key={j}>{ex}</li>)}
                  </ul>
                </li>
              ))}
            </ul>
          ) : (
            <ul style={{margin:0,paddingLeft:14,fontSize:11,color:popup.color,lineHeight:1.8,listStyleType:"disc"}}>
              {popup.def.map((s,i)=><li key={i}>{s}</li>)}
            </ul>
          )}
          {popup.url && (
            <a href={popup.url} target="_blank" rel="noopener noreferrer"
              style={{display:"inline-block",marginTop:8,fontSize:11,color:popup.color,fontWeight:600,textDecoration:"underline",opacity:0.8}}>
              Race info →
            </a>
          )}
        </div>
      )}

      <div style={{padding:16}}>

        {active==="overview" && (()=>{
          const monthLines = (months) => {
            if (months <= 1) return {};
            const stops = [];
            for (let i = 1; i < months; i++) {
              const p = (i / months * 100).toFixed(3);
              stops.push(`transparent calc(${p}% - 1px)`,`rgba(0,0,0,0.13) calc(${p}% - 1px)`,`rgba(0,0,0,0.13) ${p}%`,`transparent ${p}%`);
            }
            return {backgroundImage:`linear-gradient(to right,${stops.join(",")})`};
          };
          return (<>
          <div style={{fontWeight:600,fontSize:16,marginBottom:4}}>Rubio 1500m — full year</div>
          <div style={{color:"#888",fontSize:12,marginBottom:16}}>March 2026 – July 2027 · 5:30 mile baseline · Rubio pace ladder</div>

          <div style={{fontWeight:600,fontSize:13,marginBottom:12}}>Phases</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(12,1fr)",gap:2,marginBottom:16}}>
            {[
              {label:"Winter",months:2,color:"#E8F0FF",tc:"#1A2E70"},
              {label:"Spring",months:3,color:"#E8F5E4",tc:"#2D6A1A"},
              {label:"Summer",months:3,color:"#FFF8E0",tc:"#7A5000"},
              {label:"Fall",  months:3,color:"#FFF0E0",tc:"#7A3000"},
              {label:"Winter",months:1,color:"#E8F0FF",tc:"#1A2E70"},
            ].map((s,i)=>(
              <div key={i} style={{gridColumn:`span ${s.months}`,background:s.color,borderRadius:3,padding:"2px 4px",textAlign:"center",fontSize:8,fontWeight:600,color:s.tc}}>{s.label}</div>
            ))}
            {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map(m=>(
              <div key={m} style={{textAlign:"center",fontSize:9,color:"#aaa",fontWeight:500,padding:"2px 0"}}>{m}</div>
            ))}
            {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map(m=>(
              <div key={m+"26"} style={{textAlign:"center",fontSize:9,color:"#aaa",padding:"2px 0"}}>2026</div>
            ))}
            {[
              {label:"",months:2,color:"#efefef",id:null},
              {label:"Phase 0",sub:"Spring transition",months:4,color:"#FDDDA8",textColor:"#6A3800",soon:false,id:"p0"},
              {label:"Phase 1a",sub:"Recovery",months:1,color:"#D8F0C4",textColor:"#1A4800",soon:false,id:"p1a"},
              {label:"Phase 1b",sub:"XC aerobic",months:2,color:"#8DC86C",textColor:"#0A2E00",soon:false,id:"p1b"},
              {label:"Phase 1c",sub:"XC race prep",months:2,color:"#3A9828",textColor:"#D8F0C4",soon:true,id:"p1c"},
              {split:true,months:1,phases:[
                {label:"Phase 1d",sub:"XC taper",color:"#B8E09C",textColor:"#1A4800",soon:true,id:"p1d"},
                {label:"Phase 2a",sub:"Transition",color:"#CAD8F8",textColor:"#0A1E70",soon:true,id:"p2a"},
              ]},
            ].map((p,i)=> p.split ? (
              <div key={i} style={{gridColumn:`span ${p.months}`,display:"flex",flexDirection:"row",gap:2}}>
                {p.phases.map((ph,j)=>(
                  <div key={j} onClick={()=>ph.id&&!ph.soon&&setActive(ph.id)}
                    className={ph.id&&!ph.soon?"clickable":""}
                    style={{flex:1,background:ph.color,borderRadius:3,padding:"5px 2px",
                      textAlign:"center",color:ph.textColor,overflow:"hidden",
                      cursor:ph.id&&!ph.soon?"pointer":"default",opacity:ph.soon?0.6:1,
                      minHeight:36,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:1}}>
                    <div style={{fontSize:8,fontWeight:700,whiteSpace:"nowrap"}}>{ph.label}</div>
                    <div style={{fontSize:7,fontWeight:400,opacity:0.8,whiteSpace:"nowrap"}}>{ph.sub}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div key={i} onClick={()=>p.id&&!p.soon&&setActive(p.id)}
                className={p.id&&!p.soon?"clickable":""}
                style={{gridColumn:`span ${p.months}`,backgroundColor:p.color,...monthLines(p.months),borderRadius:4,padding:"5px 4px",
                  textAlign:"center",color:p.textColor||"#ccc",overflow:"hidden",
                  cursor:p.id&&!p.soon?"pointer":"default",opacity:p.soon?0.6:1,
                  minHeight:36,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:1}}>
                <div style={{fontSize:9,fontWeight:700,whiteSpace:"nowrap"}}>{p.label}</div>
                {p.sub && <div style={{fontSize:8,fontWeight:400,opacity:0.8,whiteSpace:"nowrap"}}>{p.sub}</div>}
              </div>
            ))}
            {Array.from({length:12},(_,i)=>{
              const dayRaces=[{month:4,day:30,label:"5k"},{month:5,day:13,label:"1mi"},{month:6,day:11,label:"5k"},{month:6,day:25,label:"5k"}].filter(r=>r.month===i);
              const isCurrentMonth=today.getFullYear()===2026&&today.getMonth()===i;
              const daysInMonth=new Date(2026,i+1,0).getDate();
              return (
                <div key={`rm-${i}`} style={{position:"relative",height:22}}>
                  {isCurrentMonth&&(()=>{
                    const pct=(today.getDate()/daysInMonth*100).toFixed(1);
                    return <div style={{position:"absolute",left:`${pct}%`,top:0,transform:"translateX(-50%)",display:"flex",flexDirection:"column",alignItems:"center",gap:1}}>
                      <div style={{width:1,height:12,background:"#7F77DD"}}/>
                      <div style={{fontSize:7,color:"#7F77DD",whiteSpace:"nowrap",fontWeight:600}}>today</div>
                    </div>;
                  })()}
                  {dayRaces.map((r,j)=>{
                    const pct=(r.day/daysInMonth*100).toFixed(1);
                    return (
                      <div key={j} style={{position:"absolute",left:`${pct}%`,top:0,transform:"translateX(-50%)",display:"flex",flexDirection:"column",alignItems:"center",gap:1}}>
                        <div style={{width:1,height:12,background:"#999"}}/>
                        <div style={{fontSize:7,color:"#999",whiteSpace:"nowrap",fontWeight:600,letterSpacing:"0.02em"}}>{r.label}</div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {[
              {label:"Winter",months:2,color:"#E8F0FF",tc:"#1A2E70"},
              {label:"Spring",months:3,color:"#E8F5E4",tc:"#2D6A1A"},
              {label:"Summer",months:2,color:"#FFF8E0",tc:"#7A5000"},
              {label:"",      months:5,color:"transparent",tc:"transparent"},
            ].map((s,i)=>(
              <div key={i} style={{gridColumn:`span ${s.months}`,background:s.color,borderRadius:3,padding:"2px 4px",textAlign:"center",fontSize:8,fontWeight:600,color:s.tc}}>{s.label}</div>
            ))}
            {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map(m=>(
              <div key={m+"m27"} style={{textAlign:"center",fontSize:9,color:"#aaa",padding:"2px 0"}}>{m}</div>
            ))}
            {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map(m=>(
              <div key={m+"27"} style={{textAlign:"center",fontSize:9,color:"#aaa",padding:"2px 0"}}>2027</div>
            ))}
            {[
              {label:"Phase 2b",sub:"Track aerobic endurance",months:2,color:"#90A8E8",textColor:"#07104A",soon:true,id:"p2b"},
              {label:"Phase 2c",sub:"Pre-comp",months:2,color:"#5848C8",textColor:"#E8E0FF",soon:true,id:"p2c"},
              {label:"Phase 2d",sub:"Comp",months:2,color:"#3018A0",textColor:"#E0D8FF",soon:true,id:"p2d"},
              {label:"",months:6,color:"#efefef",id:null},
            ].map((p,i)=>(
              <div key={i+"27"} onClick={()=>p.id&&!p.soon&&setActive(p.id)}
                className={p.id&&!p.soon?"clickable":""}
                style={{gridColumn:`span ${p.months}`,backgroundColor:p.color,...monthLines(p.months),borderRadius:4,padding:"5px 4px",
                  textAlign:"center",color:p.textColor||"#ccc",overflow:"hidden",
                  cursor:p.id&&!p.soon?"pointer":"default",opacity:p.soon?0.6:1,
                  minHeight:36,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:1}}>
                <div style={{fontSize:9,fontWeight:700,whiteSpace:"nowrap"}}>{p.label}</div>
                {p.sub && <div style={{fontSize:8,fontWeight:400,opacity:0.8,whiteSpace:"nowrap"}}>{p.sub}</div>}
              </div>
            ))}
          </div>

          <div style={{marginBottom:24}}>
            {overviewPhases.map(o=>(
              <div key={o.id} onClick={()=>!o.soon&&setActive(o.id)}
                className={!o.soon?"clickable-lift":""}
                style={{display:"flex",marginBottom:8,borderRadius:8,overflow:"hidden",
                  border:"1px solid #eee",cursor:o.soon?"default":"pointer",opacity:o.soon?0.65:1}}>
                <div style={{background:o.color,padding:"10px 12px",width:140,flexShrink:0,
                  display:"flex",flexDirection:"column",justifyContent:"center"}}>
                  <div style={{fontWeight:700,fontSize:12,color:o.textColor}}>{o.label}</div>
                  <div style={{fontSize:10,color:o.textColor,opacity:0.85}}>{o.sub}</div>
                  <div style={{fontSize:10,color:o.textColor,opacity:0.7,marginTop:2}}>{o.dates}</div>
                </div>
                <div style={{padding:"10px 12px",flex:1,background:"#fff"}}>
                  <div style={{display:"flex",gap:12,marginBottom:4}}>
                    <span style={{fontSize:11,color:"#888"}}>{o.weeks} weeks</span>
                    <span style={{fontSize:11,color:"#888"}}>{o.mi}</span>
                    {o.soon && <span style={{fontSize:10,color:"#bbb",fontStyle:"italic"}}>coming soon</span>}
                  </div>
                  <div style={{fontSize:11,color:"#666",lineHeight:1.6}}>{o.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{marginTop:16,display:"flex",gap:8,flexWrap:"wrap"}}>
            <span onClick={()=>setActive("principles")} className="nav-link" style={{fontSize:12,color:"#7F77DD",background:"#F0EFFE",border:"1px solid #C4BFEE",borderRadius:6,padding:"5px 12px",fontWeight:600,cursor:"pointer",display:"inline-block"}}>Training Principles →</span>
            <span onClick={()=>setActive("reference")} className="nav-link" style={{fontSize:12,color:"#7F77DD",background:"#F0EFFE",border:"1px solid #C4BFEE",borderRadius:6,padding:"5px 12px",fontWeight:600,cursor:"pointer",display:"inline-block"}}>Training definitions →</span>
            <span onClick={()=>setActive("pace-calc")} className="nav-link" style={{fontSize:12,color:"#7F77DD",background:"#F0EFFE",border:"1px solid #C4BFEE",borderRadius:6,padding:"5px 12px",fontWeight:600,cursor:"pointer",display:"inline-block"}}>Pace Calculator →</span>
          </div>

        </>);})()}

        {active==="principles" && (<>
          <div onClick={goBack} className="nav-link" style={{cursor:"pointer",display:"inline-flex",alignItems:"center",fontSize:12,color:"#7F77DD",background:"#F0EFFE",border:"1px solid #C4BFEE",borderRadius:6,padding:"4px 10px",fontWeight:600,marginBottom:14}}>← Back to overview</div>
          <div style={{fontWeight:700,fontSize:17,marginBottom:4}}>Joe Rubio's Training Principles</div>
          <div style={{fontSize:12,color:"#aaa",marginBottom:20}}>For the competitive 1500m runner</div>
          {[
            ["The 1500m is primarily an aerobic event", "76% aerobic / 22% anaerobic / 2% phosphate. Training breakdown: 45% aerobic conditioning, 20% anaerobic conditioning (tempo), 20% aerobic capacity, 10% anaerobic capacity, 5% phosphates."],
            ["Build aerobic base first", "Spend 6–8 months before outdoor season developing VO2max through 5k/XC-style training. Fast spring speed work doesn't work without this foundation."],
            ["Maintain leg speed year-round", "Short, relaxed speed sessions (5–60 sec) throughout fall and winter. Relaxed speed only — \"barf-o-rama\" sessions do more harm than good."],
            ["Follow the program — don't self-select", "Athletes gravitate toward what they're good at and avoid what's uncomfortable. Do the scheduled workout at the scheduled pace, not a more comfortable substitute."],
            ["Progression", "Increase workload by doing more, doing it faster, or doing it with less recovery — never all three at once. Allow 3–4 weeks to adapt before raising the stimulus again."],
            ["Pre-set workload volumes", "Determine total volume at each pace before the season starts. Enthusiasm on a good day is not a reason to exceed the plan. Adjust annually, not weekly."],
            ["Rest intervals by pace", "Recovery = a multiple of the time run: 400 pace = 8×, 800 = 4×, 1500 = 2×, 3k = 1×, 5k = 0.75×, 10k = 0.5×, tempo = 0.25×."],
            ["Set workout paces from race results", "Use the Horwill rule (4–6 sec/400m per step up the ladder) from a recent race result. Train optimally, race maximally. If workout paces exceed race paces, you're overreaching."],
            ["Don't race the workouts — race the races", "Complete workouts at the correct prescribed pace. Running a workout faster than prescribed doesn't make you fitter; it leaves your fitness at the track instead of in the race."],
            ["Multi-paced / over-under training", "Every week includes one workout faster than primary race pace, one at race pace, one slower. No energy system is ever fully neglected."],
            ["Race consistently", "Race a 5k–half marathon at least monthly in summer/fall. On track, race every 2–3 weeks. Need 3–4 early-season races before key meets. Set a specific goal for every race — plan your race, race your plan."],
            ["Recovery days and cutback weeks", "Take 1–2 full recovery days per week. Schedule a cutback week every 4th week, reducing volume 15–20%. The goal is to exit the week feeling fresher than you entered it. Rest is not a four-letter word."],
            ["Make hard days hard", "Polarize easy and hard days completely. AM runs, longer warm-ups, strides, and weights all belong on hard days. Trying to make every day moderate is less effective than alternating truly easy days with genuinely hard ones."],
            ["AM runs before hard sessions", "A 20–40 min easy run 4–6 hours before a hard afternoon session elevates human growth hormone and makes the PM workout feel measurably easier. This is why elite milers run before big meets."],
            ["Never raise mileage and intensity simultaneously", "Mileage and workout intensity are two separate stresses. Increase mileage first (summer/fall), then raise intensity once the body has adapted. Doing both at once is how athletes get injured and blame the mileage."],
            ["One primary effort per week", "Schedule one genuinely hard workout per week. All other sessions are maintenance. The primary session is the one that should make you slightly nervous — everything else supports it."],
            ["The 10-days-out rule", "A hard workout pays off approximately 10 days after it's completed. Schedule your most race-specific sessions 10 days before key meets, then coast in with lighter miles."],
            ["Short intervals on soft surfaces in fall/winter", "Run 200s, 300s, and 400s on dirt, grass, or woodchip in fall and winter — not the track. Builds lower leg strength and keeps the athlete hungry for the rubber oval."],
            ["Multi-year commitment", "Significant improvements don't come in year 1 or 2. Treat post-collegiate running like a 4-year program. Patience, consistency, and progressive annual increases in workload are the mechanism."],
            ["Stay healthy above all", "Injuries must be treated immediately and aggressively. More than one cold/flu per season signals something is wrong with recovery or diet. You cannot improve what you cannot train."],
            ["Warm up properly", "The warm-up is one of the most underutilized parts of training. Standard routine: 25–30 min easy-moderate followed by 6 strides at race-specific paces (2 @ 3k, 2 @ 1500, 2 @ 800). This volume is necessary preparation for the intensive pre-comp warm-up — athletes who skip it won't be able to handle it when it counts."],
            ["Weekly mileage is a byproduct, not a goal", "Build the schedule around training components and the mileage takes care of itself. Minimum for a competitive miler on this program: 65–70 mi/week (females), 75–80 mi/week (males), increasing 5–10% annually."],
          ].map(([title, body], i) => (
            <div key={i} style={{display:"flex",gap:14,marginBottom:16,padding:"14px 16px",background:"#fafafa",border:"1px solid #eee",borderRadius:8}}>
              <div style={{fontWeight:700,fontSize:16,color:"#C4BFEE",flexShrink:0,width:24,textAlign:"right",lineHeight:1.4}}>{i+1}</div>
              <div>
                <div style={{fontWeight:600,fontSize:13,marginBottom:4,color:"#222"}}>{title}</div>
                <div style={{fontSize:12,color:"#555",lineHeight:1.7}}>{body}</div>
              </div>
            </div>
          ))}
        </>)}

        {active==="reference" && (<>
          <div onClick={goBack} className="nav-link" style={{cursor:"pointer",display:"inline-flex",alignItems:"center",fontSize:12,color:"#7F77DD",background:"#F0EFFE",border:"1px solid #C4BFEE",borderRadius:6,padding:"4px 10px",fontWeight:600,marginBottom:14}}>← Back to overview</div>
          <div style={{fontWeight:600,fontSize:16,marginBottom:16}}>Training definitions</div>

          <div style={{fontSize:12,lineHeight:1.6,marginBottom:32}}>
            <div style={{fontWeight:600,color:"#444",marginBottom:10,display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
              Pace definitions —
              <span style={{display:"inline-flex",alignItems:"center",gap:4}}>
                <input
                  value={baselineMile}
                  onChange={e=>setBaselineMile(e.target.value)}
                  style={{width:40,border:"none",borderBottom:"1px solid #7F77DD",fontWeight:700,color:"#7F77DD",fontSize:12,textAlign:"center",outline:"none",background:"transparent",padding:"0 2px"}}
                  placeholder="5:30"
                />
                <span style={{fontWeight:400,color:"#888"}}>mile baseline</span>
              </span>
              <span style={{fontWeight:400,color:"#aaa",fontSize:11}}>— Rubio pace ladder</span>
            </div>
            <div style={{overflowX:"auto"}}>
              <table style={{borderCollapse:"collapse",width:"100%",fontSize:11}}>
                <thead>
                  <tr style={{background:"#fafafa"}}>
                    {["Category","% VO2max","Pace","sec/400m","min/mile","Definition","Outcomes"].map(h=>(
                      <th key={h} style={{...th,fontSize:11,padding:"6px 10px"}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    {category:"Recovery",color:"#444441",bg:"#F1EFE8",pct:"~55-65%",rows:[
                      ["Recovery",`${pp(6*step+11)}+ sec`,`${pMile(6*step+11).replace("~","")}+`,"20-45 min of slow easy jogging. No faster than 65% of 5k pace.","Muscle, tendon and neuromuscular regeneration."],
                    ]},
                    {category:"Aerobic Conditioning",color:"#085041",bg:"#E1F5EE",pct:"55-75%",rows:[
                      ["AE (endurance)",`${pp(6*step+5)}–${pp(6*step+11)} sec`,`${pMile(6*step+5)}–${pMile(6*step+11).replace("~","")}`,"30-120+ min runs starting at recovery pace, naturally picking up to 70-75% of 5k fitness by the end.","Improved oxidative capacity, increased mitochondria, improved O2 delivery, stronger joints and tendons."],
                      ["Marathon pace",pSec(6*step),pMile(6*step),"4-5 sec/400m faster than AE. Used in the latter stages of long runs and as bookends in tempo sessions.","Bridges aerobic conditioning and tempo zones."],
                    ]},
                    {category:"Anaerobic Conditioning",color:"#412402",bg:"#FAC775",pct:"75-90%",rows:[
                      ["Tempo",pSec(5*step),pMile(5*step),"15-25 min sustained effort at half marathon pace. Comfortably hard.","Increased stroke volume, capillary density, improved fractional utilization of VO2max."],
                    ]},
                    {category:"Aerobic Capacity",color:"#633806",bg:"#FAEEDA",pct:"90-100%",rows:[
                      ["10k",pSec(4*step),pMile(4*step),"2-8 min reps at 90% VO2max. Used in fartlek on efforts and longer interval sessions.","Increased adaptation of working muscles to utilize glycolytic and oxidative enzymes."],
                      ["5k",pSec(3*step),pMile(3*step),"2-8 min reps at 95-100% VO2max. The primary VO2max development pace.","Direct development of VO2max."],
                      ["3k",pSec(2*step),pMile(2*step),"Shorter reps at 100-105% VO2max. Use sparingly.","Increased blood buffering capacity and fast twitch muscle activation."],
                      ["Fartlek","varies","varies","Surges off a solid AE base pace. Off recovery at AE pace - not a jog.","Develops aerobic capacity and the ability to surge off a hard base."],
                      ["Adams State reps",pSec(3*step),pMile(3*step),"Mile reps on a 1500m uphill XC course. Run same section downhill after each rep.","Develops efficiency and turnover on both uphill and downhill terrain."],
                    ]},
                    {category:"Anaerobic Capacity",color:"#72243E",bg:"#F4C0D1",pct:">100%",rows:[
                      ["1500",pSec(step),pMile(step),"30-120 sec reps at race pace. Used year-round at low volume.","Improved functional leg strength, lactic acid tolerance."],
                      ["800",pSec(0),pMile(0),"30-120 sec reps faster than race pace.","Increased plasma volume, improved neuromuscular recruitment."],
                      ["400 / all-out",pSec(-step),pMile(-step),"Maximum controlled speed. Always relaxed.","Develops raw leg speed and neuromuscular efficiency."],
                    ]},
                    {category:"Phosphate",color:"#3C3489",bg:"#EEEDFE",pct:"Max",rows:[
                      ["Max / fly-ins","5-10 sec","n/a","Absolute maximum efforts of 5-10 seconds with a flying start. Full recovery between every rep.","Enhances phosphate system utilization and top-end neuromuscular recruitment."],
                    ]},
                  ].map(({category,color,bg,pct,rows})=>
                    rows.map(([pace,sec,mile,def,outcomes],i)=>(
                      <tr key={`${category}-${i}`} style={{borderBottom:`1px solid ${color}22`,background:bg+"55"}}>
                        {i===0 && <td rowSpan={rows.length} style={{...td,padding:"8px 10px",verticalAlign:"middle",whiteSpace:"nowrap",borderRight:`2px solid ${color}33`,background:bg}}>
                          <span style={{color,fontWeight:700,fontSize:11}}>{category}</span>
                        </td>}
                        {i===0 && <td rowSpan={rows.length} style={{...td,padding:"8px 10px",verticalAlign:"middle",color,fontSize:11,whiteSpace:"nowrap",borderRight:`1px solid ${color}33`,background:bg,fontWeight:600}}>{pct}</td>}
                        <td style={{...td,padding:"6px 10px",fontWeight:600,color:"#333",whiteSpace:"nowrap"}}>{pace}</td>
                        <td style={{...td,padding:"6px 10px",color:"#555",whiteSpace:"nowrap"}}>{sec}</td>
                        <td style={{...td,padding:"6px 10px",color:"#555",whiteSpace:"nowrap"}}>{mile}</td>
                        <td style={{...td,padding:"6px 10px",color:"#555",lineHeight:1.5,minWidth:180}}>{def}</td>
                        <td style={{...td,padding:"6px 10px",color:"#666",lineHeight:1.5,minWidth:180}}>{outcomes}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div style={{fontSize:11,color:"#aaa",marginTop:8}}>Update all paces after any race or time trial using Frank Horwill's rule: add/subtract 4 sec (4-min miler), 5 sec (5-min miler), or 6 sec (6-min miler) per 400m for each step up/down in distance.</div>
          </div>

          <div style={{fontSize:12,lineHeight:1.6}}>
            <div style={{fontWeight:600,color:"#444",marginBottom:10}}>Auxiliary training activities</div>
            <div style={{overflowX:"auto"}}>
              <table style={{borderCollapse:"collapse",width:"100%",fontSize:11}}>
                <thead>
                  <tr style={{background:"#fafafa"}}>
                    {["Category","Type","Definition","Outcomes"].map(h=>(
                      <th key={h} style={{...th,fontSize:11,padding:"6px 10px"}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    {cat:"Speed",color:"#712B13",bg:"#FAECE7",items:[
                      {type:"Strides",def:"15-30 sec efforts at consistent pace. Smooth, relaxed and loose. Recovery is twice the time run.",outcomes:"Maintains leg turnover, neuromuscular efficiency and running economy year-round."},
                      {type:"Accelerations",def:"Start at one pace and work through several gears to near top-end speed. Goal is relaxed speed - never straining.",outcomes:"Improves neuromuscular efficiency and lower leg strength."},
                    ]},
                    {cat:"Phosphate",color:"#3C3489",bg:"#EEEDFE",items:[
                      {type:"Fly-ins",def:"All-out max efforts of 5-10 seconds done with a flying start. Full recovery between every rep.",outcomes:"Enhances phosphate system utilization and top-end neuromuscular recruitment."},
                      {type:"All-out hills",def:"Steep incline, 80-120m. Best effort on every rep with full recovery between.",outcomes:"Builds explosive leg power and top-end hill speed."},
                    ]},
                    {cat:"Hill reps",color:"#0F6E56",bg:"#E1F5EE",items:[
                      {type:"Form",def:"Moderate 250-300m incline at tempo/10k effort. Focus on mechanics: running tall, hips forward, quick turnover, strong push-off.",outcomes:"Builds early-season leg strength and running economy."},
                      {type:"Moderate",def:"Same hill at 3k/5k effort. Form stays intact but emphasis shifts to a moderately hard uphill effort.",outcomes:"Develops strength-endurance and aerobic capacity simultaneously."},
                      {type:"Brisk",def:"Same hill at 1500/3k effort. Fast with emphasis on quick turnover. If form breaks down, the rep is done.",outcomes:"Develops anaerobic strength and race-specific power."},
                      {type:"Progressive",def:"Each successive rep run 1 sec faster than the previous. Starts at tempo effort, finishes at 1500 pace or better.",outcomes:"Builds the ability to surge when already fatigued."},
                    ]},
                    {cat:"XC / Fartlek",color:"#633806",bg:"#FAEEDA",items:[
                      {type:"Fartlek",def:"Surges off a solid AE base pace. On efforts at 10k-tempo in summer, dropping to 5k-10k by end of fall. Off recoveries stay at AE pace.",outcomes:"Develops aerobic capacity and the ability to surge consistently off a hard aerobic base."},
                      {type:"Adams State reps",def:"Mile reps on a 1500m uphill XC course. After each uphill rep and 3 min recovery, run downhill fast. Always finish with a downhill rep.",outcomes:"Develops efficiency and leg turnover on both uphill and downhill terrain."},
                      {type:"Wake Forest drill",def:"Gradual uphill slope of ~800m. Run up at 5k-10k effort, turn and run back down 10-20 sec slower, turn and run back up. Continuous. 3-8 reps total.",outcomes:"Develops sustained aerobic capacity and XC-specific strength."},
                    ]},
                  ].map(({cat,color,bg,items})=>
                    items.map(({type,def,outcomes},i)=>(
                      <tr key={`${cat}-${i}`} style={{borderBottom:`1px solid ${color}22`,background:bg+"55"}}>
                        {i===0 && <td rowSpan={items.length} style={{...td,padding:"8px 10px",verticalAlign:"middle",whiteSpace:"nowrap",borderRight:`2px solid ${color}33`,background:bg}}>
                          <span style={{color,fontWeight:700,fontSize:11}}>{cat}</span>
                        </td>}
                        <td style={{...td,padding:"6px 10px",fontWeight:600,color:"#333",whiteSpace:"nowrap"}}>{type}</td>
                        <td style={{...td,padding:"6px 10px",color:"#555",lineHeight:1.5,minWidth:200}}>{def}</td>
                        <td style={{...td,padding:"6px 10px",color:"#666",lineHeight:1.5,minWidth:180}}>{outcomes}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{marginTop:32}}>
            <div style={{fontWeight:600,color:"#444",marginBottom:10,fontSize:12}}>Workout definitions</div>
            <div style={{fontWeight:600,color:"#888",fontSize:11,marginBottom:6,marginTop:16}}>Phase 1 — XC</div>
            <ModuleList group="phase1"/>
            <div style={{fontWeight:600,color:"#888",fontSize:11,marginBottom:6,marginTop:16}}>Phase 2 — Track</div>
            <ModuleList group="phase2"/>
            <div style={{fontWeight:600,color:"#888",fontSize:11,marginBottom:6,marginTop:16}}>Year-round</div>
            <ModuleList group="shared"/>
          </div>
        </>)}

        {active==="p0" && (<>
          <PhaseHeader title="Phase 0 — Spring transition" subtitle="March – June 2026 · 16 weeks · Build to 65-75+ mi/week · 5:30 mile baseline" onBack={goBack}/>
          <WeekTable blocks={phase1blocks} activeId={popup?.cellId} onClickCell={handleCellClick} checked={checked} onToggle={toggleCheck} onBulkToggle={toggleWeekCheck} weekOffset={0} b4={b4}/>
        </>)}

        {active==="p1a" && (<>
          <PhaseHeader title="Phase 1a — Active recovery" subtitle="July 2026 · 4 weeks · Mandatory reset before XC build" onBack={goBack}/>
          <WeekTable blocks={phase2ablocks} activeId={popup?.cellId} onClickCell={handleCellClick} checked={checked} onToggle={toggleCheck} onBulkToggle={toggleWeekCheck} weekOffset={16} b4={b4}/>
          <div style={{fontWeight:600,fontSize:14,marginBottom:12,marginTop:8}}>Notes</div>
          <div style={{fontSize:11,color:"#555",lineHeight:1.8,paddingLeft:4}}>
            <div style={{marginBottom:8}}><strong>Week 1:</strong> Completely off. No running. Rest, recover mentally, and tend to any niggles aggressively.</div>
            <div style={{marginBottom:8}}><strong>Week 2:</strong> Run every other day only. Length and pace entirely up to you. Keep it social and easy. No structure.</div>
            <div style={{marginBottom:8}}><strong>Week 3:</strong> Resume daily easy running. Light fartleks optional if the mood hits. Nothing forced.</div>
            <div><strong>Week 4:</strong> Resume full summer/fall weekly schedule. Experienced athletes should reach 90-100% mileage within 2-4 weeks of this point.</div>
          </div>
        </>)}

        {active==="p1b" && (<>
          <PhaseHeader title="Phase 1b — XC aerobic endurance" subtitle="August – October 2026 · 8 weeks · Build to 75 mi/week" onBack={goBack}/>
          <WeekTable blocks={phase1bblocks} activeId={popup?.cellId} onClickCell={handleCellClick} checked={checked} onToggle={toggleCheck} onBulkToggle={toggleWeekCheck} weekOffset={20} b4={b4}/>
        </>)}

        {active==="pace-calc" && (() => {
          const totalSec = (parseInt(pcHrs)||0)*3600 + (parseInt(pcMin)||0)*60 + (parseFloat(pcSec)||0);
          const raceDist = raceDistances.find(d => d.label === pcDist);
          const raceM = raceDist?.m || 0;
          const valid = totalSec > 0 && raceM > 0;
          const per400 = valid ? totalSec / raceM * 400 : 0;
          const perKm  = valid ? totalSec / raceM * 1000 : 0;
          const perMile = valid ? totalSec / raceM * 1609.344 : 0;
          const visibleSplits = splitDistances.filter(s => s.m <= raceM + 0.01);
          const inputStyle = {width:46,padding:"5px 6px",border:"1px solid #ddd",borderRadius:6,fontSize:13,textAlign:"center",outline:"none"};
          return (<>
            <div onClick={goBack} className="nav-link" style={{cursor:"pointer",display:"inline-flex",alignItems:"center",fontSize:12,color:"#7F77DD",background:"#F0EFFE",border:"1px solid #C4BFEE",borderRadius:6,padding:"4px 10px",fontWeight:600,marginBottom:14}}>← Overview</div>
            <div style={{fontWeight:600,fontSize:16,marginBottom:16}}>Pace Calculator</div>

            <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap",marginBottom:20,background:"#fafafa",border:"1px solid #eee",borderRadius:8,padding:"12px 16px"}}>
              <input type="number" min="0" max="23" value={pcHrs} onChange={e=>setPcHrs(e.target.value)} style={inputStyle} placeholder="0"/>
              <span style={{color:"#aaa",fontSize:12}}>h</span>
              <input type="number" min="0" max="59" value={pcMin} onChange={e=>setPcMin(e.target.value)} style={inputStyle} placeholder="00"/>
              <span style={{color:"#aaa",fontSize:12}}>min</span>
              <input type="number" min="0" max="59.99" step="0.01" value={pcSec} onChange={e=>setPcSec(e.target.value)} style={{...inputStyle,width:58}} placeholder="00"/>
              <span style={{color:"#aaa",fontSize:12}}>sec</span>
              <span style={{color:"#ccc",fontSize:12,margin:"0 2px"}}>for</span>
              <select value={pcDist} onChange={e=>setPcDist(e.target.value)}
                style={{padding:"5px 8px",border:"1px solid #ddd",borderRadius:6,fontSize:13,background:"#fff",outline:"none"}}>
                {raceDistances.map(d=><option key={d.label} value={d.label}>{d.label}</option>)}
              </select>
            </div>

            {valid && (
              <div style={{display:"flex",gap:0,flexWrap:"wrap",marginBottom:20,border:"1px solid #C4BFEE",borderRadius:8,overflow:"hidden"}}>
                {[["PER 400m", per400],["PER KM", perKm],["PER MILE", perMile]].map(([label, sec], i) => (
                  <div key={label} style={{flex:1,minWidth:90,padding:"10px 14px",background: i%2===0?"#F0EFFE":"#E8E4FC",borderRight: i<2?"1px solid #C4BFEE":"none"}}>
                    <div style={{fontSize:10,color:"#7F77DD",fontWeight:600,marginBottom:3,letterSpacing:"0.05em"}}>{label}</div>
                    <div style={{fontSize:17,fontWeight:700,color:"#3D2D9E",fontVariantNumeric:"tabular-nums"}}>{fmtTime(sec)}</div>
                  </div>
                ))}
              </div>
            )}

            {valid ? (
              <div style={{overflowX:"auto"}}>
                <table style={{borderCollapse:"collapse",fontSize:12,width:"100%",maxWidth:300}}>
                  <thead>
                    <tr>
                      <th style={{...th,padding:"6px 14px"}}>Distance</th>
                      <th style={{...th,padding:"6px 14px"}}>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSplits.map(({label, m: splitM}) => {
                      const splitSec = totalSec / raceM * splitM;
                      const isFinish = Math.abs(splitM - raceM) < 0.01;
                      return (
                        <tr key={label} style={{background: isFinish ? "#F0EFFE" : "transparent"}}>
                          <td style={{...td,padding:"5px 14px",color: isFinish ? "#3D2D9E" : "#333",fontWeight: isFinish ? 700 : 400}}>
                            {label}{isFinish && <span style={{fontSize:10,color:"#7F77DD",marginLeft:6,fontWeight:400}}>finish</span>}
                          </td>
                          <td style={{...td,padding:"5px 14px",fontVariantNumeric:"tabular-nums",color: isFinish ? "#3D2D9E" : "#333",fontWeight: isFinish ? 700 : 500}}>
                            {fmtTime(splitSec)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{color:"#bbb",fontSize:12,paddingTop:4}}>Enter a time and distance above to see splits.</div>
            )}
          </>);
        })()}

      </div>
    </div>
  );
}
