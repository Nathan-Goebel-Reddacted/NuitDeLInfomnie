import { describe, expect, test } from 'bun:test';
import type { Atlas } from './data';
import { matchEmergency, matchPays, matchProtocol } from './assistant';

const protocols = [
  {
    id: 'hemorragie',
    title: 'Hémorragie',
    keywords: ['hemorragie', 'saigne', 'sang'],
    steps: ['Comprime la plaie.', 'Appelle les secours.'],
    warnings: ['Ne retire pas un corps étranger.'],
  },
  {
    id: 'eau_potable',
    title: 'Rendre l’eau potable',
    keywords: ['eau', 'potable', 'boire'],
    steps: ['Filtre l’eau.', 'Fais-la bouillir.'],
    warnings: [],
  },
];

const atlas = {
  donnees: {
    niveaux: { '1': 'Risque faible', '3': 'Risque élevé' },
    categories: { sanitaire: { nom: 'Sanitaire' }, naturel: { nom: 'Catastrophes naturelles' } },
  },
  pays: [
    {
      nom: 'Brésil',
      danger: {
        categories: { sanitaire: { niveau: 3, texte: 'Dengue présente.' } },
        zone: { nom: 'Amazonie', pourquoi: 'Faune dangereuse.' },
      },
    },
    { nom: 'Oman', danger: { categories: {} } },
  ],
} as unknown as Atlas;

describe('matchProtocol', () => {
  test('retourne le protocole au meilleur score, formaté', () => {
    const out = matchProtocol('au secours ça saigne, hémorragie !', protocols);
    expect(out).toContain('Hémorragie');
    expect(out).toContain('1. Comprime la plaie.');
    expect(out).toContain('⚠️');
  });

  test('aucun mot-clé → null', () => {
    expect(matchProtocol('quelle heure est-il ?', protocols)).toBeNull();
  });
});

describe('matchPays', () => {
  test('nom de pays + intention → risques formatés', () => {
    const out = matchPays('quels sont les risques au Brésil ?', atlas);
    expect(out).toContain('Risques — Brésil');
    expect(out).toContain('Sanitaire : Risque élevé — Dengue présente.');
    expect(out).toContain('⚠️ Amazonie');
  });

  test('pays cité sans mot d’intention → null', () => {
    expect(matchPays('je pense au Brésil', atlas)).toBeNull();
  });

  test('pas de faux positif sur une sous-chaîne (oman dans “romande”)', () => {
    expect(matchPays('je suis en suisse romande, un danger ?', atlas)).toBeNull();
  });
});

describe('matchEmergency', () => {
  const zones = [
    { code: 'default', label: 'International', numbers: [{ name: 'Urgences', number: '112' }] },
    {
      code: 'france',
      label: 'France',
      numbers: [
        { name: 'Urgences', number: '112' },
        { name: 'SAMU', number: '15' },
      ],
    },
  ];

  test('intention urgence → numéros de la zone France', () => {
    const out = matchEmergency('quel numéro appeler en urgence ?', zones);
    expect(out).toContain('France');
    expect(out).toContain('- SAMU : 15');
  });

  test('sans intention → null', () => {
    expect(matchEmergency('bonjour comment vas-tu', zones)).toBeNull();
  });
});
