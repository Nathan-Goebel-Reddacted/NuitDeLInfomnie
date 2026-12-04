import type { CategorieId, DonneesDangers } from '../domain/danger';
import { ApiError, apiRequest } from './api';
import type { Atlas, Pays } from './data';

export interface ChatTurn {
  text: string;
  offline: boolean;
}

interface ChatResponse {
  model: string;
  reply: string;
  session_id: string;
}

interface Protocol {
  id: string;
  title: string;
  keywords: string[];
  steps: string[];
  warnings: string[];
}

interface EmergencyZone {
  code: string;
  label: string;
  numbers: { name: string; number: string }[];
}

const PAYS_INTENT = new Set([
  'risque',
  'risques',
  'danger',
  'dangers',
  'dangereux',
  'voyage',
  'voyager',
  'pays',
  'aller',
  'partir',
  'rendre',
  'securite',
  'sante',
]);

const URGENCE_INTENT = new Set([
  'numero',
  'numeros',
  'urgence',
  'urgences',
  'appeler',
  'secours',
  'samu',
  'pompiers',
  'police',
  'ambulance',
  '112',
  '15',
  '17',
  '18',
]);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function words(value: string): Set<string> {
  return new Set(normalize(value).match(/[a-z0-9]+/g) ?? []);
}

export function matchProtocol(prompt: string, protocols: Protocol[]): string | null {
  const query = normalize(prompt);
  let best: Protocol | null = null;
  let bestScore = 0;
  for (const proto of protocols) {
    const score = proto.keywords.reduce((n, kw) => n + (query.includes(normalize(kw)) ? 1 : 0), 0);
    if (score > bestScore) {
      best = proto;
      bestScore = score;
    }
  }
  if (!best) return null;
  const lines = [best.title, '', ...best.steps.map((step, i) => `${i + 1}. ${step}`)];
  if (best.warnings.length) lines.push('', '⚠️ ' + best.warnings.join(' '));
  return lines.join('\n');
}

export function matchPays(prompt: string, atlas: Atlas): string | null {
  if (![...words(prompt)].some((w) => PAYS_INTENT.has(w))) return null;
  const query = normalize(prompt);
  let found: Pays | null = null;
  for (const pays of atlas.pays) {
    if (!pays.danger) continue;
    const nom = normalize(pays.nom);
    if (nom.length < 4) continue;
    const re = new RegExp(`\\b${nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
    if (re.test(query) && (!found || nom.length > normalize(found.nom).length)) found = pays;
  }
  if (!found?.danger) return null;
  return formatPays(found, atlas.donnees);
}

function formatPays(pays: Pays, donnees: DonneesDangers): string {
  const lines = [`Risques — ${pays.nom} :`];
  for (const [cat, value] of Object.entries(pays.danger!.categories)) {
    if (!value) continue;
    const label = donnees.categories[cat as CategorieId]?.nom ?? cat;
    const niveau = value.niveau ? donnees.niveaux[String(value.niveau)] : undefined;
    const parts = [niveau, value.texte].filter(Boolean);
    if (parts.length) lines.push(`- ${label} : ${parts.join(' — ')}`);
  }
  const zone = pays.danger!.zone;
  if (zone?.pourquoi) lines.push(`⚠️ ${zone.nom} : ${zone.pourquoi}`);
  return lines.join('\n');
}

export function matchEmergency(prompt: string, zones: EmergencyZone[]): string | null {
  if (![...words(prompt)].some((w) => URGENCE_INTENT.has(w))) return null;
  const zone = zones.find((z) => z.code === 'france') ?? zones[0];
  if (!zone) return null;
  return [
    `Numéros d'urgence — ${zone.label} :`,
    ...zone.numbers.map((n) => `- ${n.name} : ${n.number}`),
  ].join('\n');
}

async function cached<T>(path: string): Promise<T | null> {
  try {
    return await apiRequest<T>(path);
  } catch {
    return null;
  }
}

async function offlineAnswer(prompt: string, atlas: Atlas | null): Promise<string> {
  const protocols = await cached<Protocol[]>('/api/protocols');
  const byProtocol = protocols && matchProtocol(prompt, protocols);
  if (byProtocol) return byProtocol;

  if (atlas) {
    const byPays = matchPays(prompt, atlas);
    if (byPays) return byPays;
  }

  const zones = await cached<EmergencyZone[]>('/api/emergency');
  const byEmergency = zones && matchEmergency(prompt, zones);
  if (byEmergency) return byEmergency;

  return (
    "Je n'ai pas de réponse disponible hors connexion pour cette question. " +
    "Reconnecte-toi pour interroger l'assistant complet, ou demande un geste de secours, " +
    "les risques d'un pays, ou un numéro d'urgence."
  );
}

export async function ask(
  prompt: string,
  sessionId: string | null,
  atlas: Atlas | null,
): Promise<{ turn: ChatTurn; sessionId: string | null }> {
  if (navigator.onLine) {
    try {
      const res = await apiRequest<ChatResponse>('/ai/chat', {
        method: 'POST',
        json: { prompt, session_id: sessionId },
      });
      return { turn: { text: res.reply, offline: false }, sessionId: res.session_id };
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 0) throw error;
    }
  }
  return { turn: { text: await offlineAnswer(prompt, atlas), offline: true }, sessionId };
}
