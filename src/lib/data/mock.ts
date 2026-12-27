export type EventTemplate =
  | 'royal'
  | 'spotlight'
  | 'champion'
  | 'campus'
  | 'prestige'
  | 'traditional'
  | 'church'
  | 'startup';
export type Contestant = { id: string; slug: string; name: string; number: string; bio: string; votes: number; rank: number; category: string; color: string };

export const activeEvent = {
  id: 'miss-cameroon-2026', slug: 'miss-cameroon-2026', title: 'Miss Cameroon 2026', organizer: 'Miss Cameroon Foundation', description: 'Celebrating confident, purposeful women shaping the future of Cameroon.', closesAt: '2027-01-16T20:00:00+01:00', template: 'royal' as EventTemplate, contestants: 18, resultsVisible: true,
  rules: ['Vote packages start at 500 FCFA via MTN MoMo or Orange Money.', 'Paid votes are final once payment is confirmed.', 'Voting closes Friday, 16 January at 8:00 PM WAT.'],
};

export const contestants: Contestant[] = [
  { id:'c01', slug:'amara-ngono', name:'Amara Ngono', number:'01', bio:'A law student and community literacy advocate from Yaoundé.', votes:24890, rank:1, category:'People’s Choice', color:'#e7b27c' },
  { id:'c02', slug:'diane-fotso', name:'Diane Fotso', number:'02', bio:'A fashion entrepreneur bringing sustainable style to Douala.', votes:22140, rank:2, category:'People’s Choice', color:'#b76e59' },
  { id:'c03', slug:'mireille-enye', name:'Mireille Enye', number:'03', bio:'A health volunteer and aspiring public health researcher.', votes:19870, rank:3, category:'Community', color:'#786159' },
  { id:'c04', slug:'linda-njie', name:'Linda Njie', number:'04', bio:'A Buea-based artist using murals to tell local stories.', votes:16590, rank:4, category:'Talent', color:'#ce9d76' },
  { id:'c05', slug:'sandra-ndoumbe', name:'Sandra Ndoumbe', number:'05', bio:'A teacher and founder of a youth mentorship club.', votes:14220, rank:5, category:'Community', color:'#9f6a56' },
  { id:'c06', slug:'carine-biloa', name:'Carine Biloa', number:'06', bio:'An engineer with a passion for girls in STEM.', votes:11980, rank:6, category:'Talent', color:'#b08970' },
];

export const votingPackages = [{ id:'spark', name:'Spark', votes:10, price:500 },{ id:'shine', name:'Shine', votes:30, price:1200, popular:true },{ id:'star', name:'Star', votes:75, price:2500 },{ id:'legend', name:'Legend', votes:200, price:5000 }];
export const eventTemplates = [
  { id:'royal' as EventTemplate, name:'Royal', use:'Beauty & fashion', color:'#6d275d' }, { id:'spotlight' as EventTemplate, name:'Spotlight', use:'Music & entertainment', color:'#5f3dc4' }, { id:'champion' as EventTemplate, name:'Champion', use:'Sports competitions', color:'#177245' }, { id:'campus' as EventTemplate, name:'Campus', use:'Student competitions', color:'#0b6d8a' }, { id:'prestige' as EventTemplate, name:'Prestige', use:'Corporate awards', color:'#9a6a18' }, { id:'traditional' as EventTemplate, name:'Traditional', use:'Cultural & heritage festivals', color:'#8f1f14' }, { id:'church' as EventTemplate, name:'Church', use:'Gospel, choirs & ministry', color:'#17366d' }, { id:'startup' as EventTemplate, name:'Startup', use:'Tech, startups & demo days', color:'#ff5a1f' },
];
export const faqs = [{q:'Is voting on VotezNow secure?',a:'Yes. We use secure payment partners and safeguards that help keep every vote and voter interaction protected.'},{q:'Can I vote for more than one contestant?',a:'Yes. You can support as many contestants as you choose, following each competition’s voting rules.'},{q:'How do I pay for votes?',a:'Choose a vote package and confirm securely with MTN Mobile Money or Orange Money in FCFA.'},{q:'When will my vote appear?',a:'Votes appear shortly after confirmation. If results are hidden by the organiser, totals are only revealed at the right time.'}];
