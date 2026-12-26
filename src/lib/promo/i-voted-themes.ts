/**
 * Single perfected signature celebration theme for VotezNow's "I Voted" card:
 * Warm Champagne Ivory + Deep Forest Emerald + Burnished Gold + Festive Coral.
 */
export interface IVotedSignatureTheme {
  backdrop: string;
  bokehGold: string;
  bokehEmerald: string;
  bokehCoral: string;
  notchColor: string;
  ticketBg: string;
  ticketBorder: string;
  ticketDivider: string;
  ink: string;
  muted: string;
  gold: string;
  goldBright: string;
  coral: string;
  emeraldAccent: string;
  portraitFrameBg: string;
  portraitBorder: string;
  scrimBottom: string;
}

export const IVOTED_SIGNATURE_THEME: IVotedSignatureTheme = {
  backdrop: 'linear-gradient(158deg, #fcf7ec 0%, #f5e9d3 52%, #ebd8ba 100%)',
  bokehGold: 'radial-gradient(circle, rgba(232,178,76,0.34) 0%, rgba(232,178,76,0) 70%)',
  bokehEmerald: 'radial-gradient(circle, rgba(16,120,86,0.16) 0%, rgba(16,120,86,0) 70%)',
  bokehCoral: 'radial-gradient(circle, rgba(217,95,75,0.18) 0%, rgba(217,95,75,0) 70%)',
  notchColor: '#f1e2c8',
  ticketBg: '#fffdf8',
  ticketBorder: 'rgba(11,53,41,0.13)',
  ticketDivider: 'rgba(196,138,44,0.38)',
  ink: '#0b3529',
  muted: '#526c61',
  gold: '#cc8b25',
  goldBright: '#e5ae49',
  coral: '#d95f4b',
  emeraldAccent: '#116149',
  portraitFrameBg: '#f8f2e6',
  portraitBorder: 'rgba(204,139,37,0.32)',
  scrimBottom: 'rgba(9,38,29,0.62)',
};
