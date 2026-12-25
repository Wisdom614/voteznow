export interface FaqItem {
  q: string;
  a: string;
}

export const VOTEZNOW_FAQS: FaqItem[] = [
  {
    q: 'How does voting work on VotezNow?',
    a: 'Choose a contestant, enter any number of votes you want to cast, and enter your 9-digit Cameroon Mobile Money number (with 237 already filled in). The total updates automatically in FCFA and votes are recorded once payment is confirmed.',
  },
  {
    q: 'Do I have to pick between MTN MoMo and Orange Money?',
    a: 'No. VotezNow detects your carrier automatically from your Cameroon phone number prefix (MTN: 67X, 650–654, 680–683; Orange: 69X, 655–659, 686–689) before initiating checkout.',
  },
  {
    q: 'How much does one vote cost?',
    a: 'Each organiser sets their own price per vote in FCFA inside Organiser Studio. The exact rate and live total are always shown clearly before you confirm payment.',
  },
  {
    q: 'Why is there only one competition live at a time?',
    a: 'VotezNow gives the active event the full public homepage — its own logo, theme, navigation, and contestant directory — so every voter lands directly on that competition with zero distraction.',
  },
  {
    q: 'Can an organiser hide live vote totals until the finale?',
    a: 'Yes. Organisers can toggle between live standings and hidden results at any time from Organiser Studio to keep the reveal exciting.',
  },
  {
    q: 'How do I host a competition on VotezNow?',
    a: 'Reach out through our contact form with your event dates and estimated audience, or sign in to Organiser Studio to prepare your draft, upload your logo, add contestants, and pick a theme.',
  },
];
