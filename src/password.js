// Politique de mot de passe : 10 caractères minimum, mélange de classes, pas de mot courant, pas l'identifiant.
const COMMON = ['password', 'motdepasse', 'azerty', 'qwerty', 'azertyuiop', 'admin', 'administrateur', 'ecole', 'school', 'maroc', 'morocco', 'casablanca', 'bienvenue',
  'welcome', 'demo@2026', 'demo2026', 'letmein', 'iloveyou', 'abcdef', 'abc123', '123456', '1234567', '12345678', '123456789', '1234567890', '0123456789', '1q2w3e', 'soleil', 'doudou'];

export function checkPassword(pw, { email = '', name = '' } = {}) {
  const p = String(pw ?? '');
  if (p.length < 10) return 'Mot de passe : 10 caractères minimum';
  if (p.length > 200) return 'Mot de passe trop long';
  const low = p.toLowerCase();
  if (COMMON.some((w) => low.includes(w) && w.length >= 6)) return 'Mot de passe trop courant : évitez les mots usuels et les suites de chiffres';
  if (/^(.)\1+$/.test(p)) return 'Mot de passe trop répétitif';
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length;
  if (classes < 3 && p.length < 16) return 'Mot de passe : mélangez au moins 3 types de caractères (minuscules, majuscules, chiffres, symboles) ou utilisez 16 caractères et plus';
  const local = String(email).split('@')[0].toLowerCase();
  if (local.length >= 4 && low.includes(local)) return 'Le mot de passe ne doit pas contenir l\'identifiant';
  void name;
  return null;
}
