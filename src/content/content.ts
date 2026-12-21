import type { Riddle, Station } from '../game/types';

/**
 * All texts, steps, times and points of the retro.
 * Source of truth: docs/05-moderationsplan.md and docs/04-anforderungen.md.
 */
export const STATIONS: Station[] = [
  {
    id: 'intro',
    kind: 'intro',
    title: 'Notruf vom Nordpol',
    emoji: '🚨',
    plannedMinutes: 6,
    meterAfter: 10,
    image: 'img/intro.webp',
    voice: 'audio/voice-intro.mp3',
    teaser: 'Ein Notruf geht ein …',
    story:
      'Weihnachten ist in Gefahr! Die Elfen arbeiten an zu vielen Dingen gleichzeitig, die Rentiere reden nicht mehr miteinander, und Santa ändert ständig die Prioritäten. Niemand weiß, ob alle Geschenke rechtzeitig fertig werden. Eure Mission: Rettet Weihnachten, bevor es zu spät ist! Ho-ho-help!',
    moderation:
      'Regeln: „Ihr seid ab jetzt das Christmas Rescue Team. Das Rescue Meter zeigt, wie weit Weihnachten gerettet ist. Jede Mission bringt es ein Stück weiter, und am Ende wird Weihnachten gerettet sein, versprochen. Wie gut ihr es rettet, zeigen die Geschenke. Vor jeder Mission seht ihr, womit ihr Geschenke verdient. Nach jeder Mission prüfen wir gemeinsam, was ihr geschafft habt. Und jetzt braucht jeder Elf einen Namen!“',
    tips: [
      'Das Ranking NICHT erwähnen (Überraschung). Frage „Gegen wen spielen wir?“ → „Gegen den Grinch.“',
      'Wer keinen Fantasienamen will: „Elf Thomas“ ist auch okay.',
    ],
    steps: [
      { id: 'alarm', title: 'Notruf', minutes: 1, prompt: '🚨 Notruf vom Nordpol!' },
      { id: 'rules', title: 'Spielregeln', minutes: 2, prompt: 'Rescue Meter · Geschenke · Missions-Check' },
      { id: 'names', title: 'Elfennamen', minutes: 2, prompt: 'Jeder Elf braucht einen Namen! Wie heißt du?' },
      { id: 'accept', title: 'Mission annehmen', minutes: 1, prompt: 'Nehmt ihr die Mission an?' },
    ],
    keystones: [
      { id: 'accepted', label: 'Mission angenommen, alle Elfennamen vergeben', points: 50, kind: 'manual', perPerson: true, rule: 'Alle Anwesenden haben einen Namen.' },
    ],
  },
  {
    id: 'riddle',
    kind: 'riddle',
    title: 'Nordpol-Krimi',
    emoji: '🔍',
    plannedMinutes: 8,
    meterAfter: 20,
    image: 'img/riddle.webp',
    voice: 'audio/voice-riddle.mp3',
    teaser: 'Ein rätselhafter Fall wartet auf die Detektive …',
    story:
      'Bevor wir in die Werkstatt gehen: ein Fall für die Nordpol-Detektive! Stellt Fragen, die nur mit Ja, Nein oder „unwichtig“ beantwortet werden. Jede Person stellt mindestens eine Frage. Steckt ihr fest, könnt ihr einen Hinweis kaufen – das kostet aber Geschenke.',
    moderation:
      'Nur mit „Ja“, „Nein“ oder „Unwichtig“ antworten. Nach ca. 3 Min. ohne Fortschritt auf die Hinweise hinweisen. Mitzählen, ob jede Person gefragt hat.',
    tips: [
      'Eine Person stellt alle Fragen → „Wer hat noch nicht gefragt? Ohne alle gibt es den Bonus nicht.“',
    ],
    steps: [
      { id: 'read', title: 'Rätsel vorlesen', minutes: 1 },
      { id: 'questions', title: 'Ja/Nein-Fragen', minutes: 6 },
    ],
    keystones: [
      { id: 'solved', label: 'Rätsel gelöst', points: 100, kind: 'auto' },
      { id: 'allAsked', label: 'Jede Person hat mindestens eine Frage gestellt', points: 50, kind: 'manual', perPerson: true, rule: 'Alle haben mindestens einmal gefragt.' },
      { id: 'timeLeft', label: 'Restzeit-Bonus (10 pro volle Minute)', points: 60, kind: 'auto' },
      { id: 'bonus', label: 'Bonusrätsel gelöst', points: 50, kind: 'auto' },
      { id: 'hints', label: 'Gekaufte Hinweise', points: -30, kind: 'auto' },
    ],
  },
  {
    id: 'm1',
    kind: 'mission',
    title: 'Chaos in der Geschenkfabrik',
    emoji: '🧝',
    plannedMinutes: 14,
    meterAfter: 35,
    image: 'img/m1.webp',
    voice: 'audio/voice-m1.mp3',
    teaser: 'In der Werkstatt stapelt sich die angefangene Arbeit …',
    story:
      'Alle Elfen sind beschäftigt, aber kaum ein Geschenk wird fertig. Überall liegt angefangene Arbeit herum. Schaut auf euren letzten Sprint!',
    moderation:
      'Inventur im Plenum: Das Team ruft rein, du schreibst mit und klebst. Bei unfertigen Spielsachen immer nachfragen: „Woran hing es?“ Danach still: Jede Person schreibt mindestens einen Zettel zu überlasteten Elfen. Engpass-Frage: „Wenn ihr eine Sache aus der Werkstatt räumen dürftet, damit mehr Geschenke fertig werden: Was wäre das?“',
    tips: [
      'Schuldzuweisung → „Lasst uns das als Werkstatt-Problem formulieren: Wo bleibt die Arbeit liegen?“',
      'Nur Ticketnummern → „Und woran hing es?“ Erst der Grund kommt auf den Zettel.',
      'Nur fertige Geschenke (alles super) → „Was hat am meisten Energie gekostet?“',
      'Wenige reden → gezielt fragen: „Was ist bei dir liegen geblieben?“',
    ],
    steps: [
      {
        id: 'inventory',
        title: 'Werkstatt-Inventur',
        minutes: 4,
        scalesWithTeam: true,
        prompt: '🎁 Fertige Geschenke: Was haben wir geliefert?\n🧸 Unfertige Spielsachen: Was ist liegen geblieben – und woran hing es?\nRuft rein, die Moderation schreibt mit.',
      },
      { id: 'write', title: 'Stilles Schreiben', minutes: 3, prompt: '🔥 Überlastete Elfen: Wo hattest du zu viel parallel oder Stress?\nJede Person schreibt mindestens einen Zettel.' },
      { id: 'cluster', title: 'Vorstellen & Clustern', minutes: 4, scalesWithTeam: true, prompt: 'Kurz vorstellen und zu den Geschenken und Spielsachen an die Wand hängen' },
      { id: 'bottleneck', title: 'Größter Engpass', minutes: 2, prompt: 'Was ist unser größter Engpass? Ein Satz: Wo bleibt die Arbeit liegen?' },
    ],
    keystones: [
      { id: 'allWrote', label: 'Jede Person hat einen Stress-Zettel geschrieben', points: 50, kind: 'manual', perPerson: true, rule: 'Mindestens ein Zettel pro Person zu 🔥 Überlastete Elfen.' },
      { id: 'whyStuck', label: 'Bei jeder unfertigen Spielsache steht der Grund', points: 30, kind: 'manual', rule: 'Nicht nur Ticketnummer/Titel, sondern der Grund (z. B. „wartete 4 Tage auf Review“).' },
      { id: 'clustered', label: 'Post-its geclustert', points: 30, kind: 'manual', rule: 'Ähnliches hängt sichtbar beieinander.' },
      { id: 'bottleneck', label: 'Größter Engpass in einem Satz formuliert', points: 80, kind: 'manual', rule: 'EIN Satz, beschreibt WO Arbeit hängt, nicht WER schuld ist. ✅ „Stories warten tagelang auf Review.“ ❌ „Max reviewt zu langsam.“' },
      { id: 'example', label: 'Engpass mit konkretem Beispiel belegt', points: 40, kind: 'manual', rule: 'Jemand nennt eine konkrete Situation aus dem Sprint.' },
      { id: 'timebox', label: 'Timebox gehalten', points: 40, kind: 'timebox' },
    ],
  },
  {
    id: 'm2',
    kind: 'mission',
    title: 'Die Rentiere streiken!',
    emoji: '🦌',
    plannedMinutes: 10,
    meterAfter: 50,
    image: 'img/m2.webp',
    voice: 'audio/voice-m2.mp3',
    teaser: 'Im Rentierstall herrscht dicke Luft …',
    story:
      'Rudolph, Blitzen, Comet und Donner sind frustriert. Ihre Zusammenarbeit funktioniert nicht mehr. Denkt an den Sprint!',
    moderation:
      '„Reihum stellt jede Person alle ihre Zettel vor, ein Satz pro Zettel.“ Ähnliches direkt dazuhängen lassen. Am Ende den gemeinsamen Satz an die Wand schreiben und Daumen-Check machen.',
    tips: [
      'Zu lang → „Ein Satz pro Zettel, Details später beim gemeinsamen Satz.“ Bei 8 Personen sind das ca. 30 Sekunden pro Person.',
      'Daumen runter ist gut! Nachfragen, Satz anpassen. „Ehrlichkeit ist hier wertvoller als 40 Geschenke.“',
      'Wird es persönlich → zurück zur Metapher: „Welches Rentier-Verhalten wollen wir öfter sehen?“',
    ],
    steps: [
      { id: 'reflect', title: 'Stille Reflexion', minutes: 3, prompt: '❤️ Wann haben wir richtig gut zusammengearbeitet?\n🌩️ Wann haben wir uns gegenseitig unnötig das Leben schwer gemacht?' },
      { id: 'share', title: 'Austausch', minutes: 4, scalesWithTeam: true, prompt: 'Reihum: Jede Person stellt alle ihre Zettel vor – ein Satz pro Zettel – und hängt sie auf.\nÄhnliches einfach dazuhängen: „Bei mir auch …“' },
      { id: 'sentence', title: 'Gemeinsamer Satz', minutes: 2, prompt: 'Unsere Zusammenarbeit wäre noch besser, wenn wir öfter ___ und seltener ___ würden.' },
    ],
    keystones: [
      { id: 'good', label: 'Mindestens ein Beispiel guter Zusammenarbeit', points: 30, kind: 'manual', rule: 'Konkrete Situation, nicht „wir sind halt ein gutes Team“.' },
      { id: 'friction', label: 'Mindestens ein Beispiel für Reibung, ohne Schuldzuweisung', points: 40, kind: 'manual', rule: 'Beschreibt Verhalten/Situation, nicht eine Person.' },
      { id: 'sentence', label: 'Gemeinsamer Satz vollständig', points: 80, kind: 'manual', rule: 'Beide Lücken gefüllt, steht an der Wand.' },
      { id: 'thumbs', label: 'Daumen-Check: alle stimmen zu', points: 40, kind: 'manual', perPerson: true, rule: 'Alle Daumen hoch oder seitlich, keiner unten.' },
      { id: 'timebox', label: 'Timebox gehalten', points: 40, kind: 'timebox' },
    ],
  },
  {
    id: 'm3',
    kind: 'mission',
    title: 'Der Wunschzettel an Santa',
    emoji: '📜',
    plannedMinutes: 12,
    meterAfter: 65,
    image: 'img/m3.webp',
    voice: 'audio/voice-m3.mp3',
    teaser: 'Santa wartet auf Post …',
    story:
      'Santa hat dieses Jahr eine Bitte: „Ich ändere ständig die Prioritäten, weil ich nicht weiß, was euch wirklich hilft. Schreibt mir einen Wunschzettel! Aber Achtung: Mein Schlitten hat nur Platz für DREI Wünsche!“',
    moderation:
      '„Schreibt eure Wünsche so: Ich wünsche mir, dass WIR … – also etwas, das wir tun können, keine Beschwerde.“ Beim Rückblick auf Engpass (M1) und Satz (M2) an der Wand zeigen.',
    tips: [
      'Nur Wünsche an „die anderen“ → „Was davon könnten wir selbst schon morgen anfangen?“',
      'Santa ist NICHT der Product Owner: „Santa steht für alles, was von außen auf uns einprasselt.“',
    ],
    steps: [
      { id: 'look', title: 'Rückblick', minutes: 2, prompt: 'Schaut auf die bisherigen Ergebnisse. Was soll sich ändern? Welche Wünsche habt ihr an Santa?' },
      { id: 'wishes', title: 'Wünsche schreiben', minutes: 4, prompt: '„Ich wünsche mir, dass wir …“ – 1 bis 3 Wünsche pro Person' },
      { id: 'cluster', title: 'Vorlesen & Clustern', minutes: 3, scalesWithTeam: true, prompt: 'Vorlesen, Doppelte zusammenlegen' },
      { id: 'vote', title: 'Schlitten beladen', minutes: 2, prompt: 'Dot-Voting: 3 Punkte pro Person. Die Top 3 kommen auf den Schlitten!' },
    ],
    keystones: [
      { id: 'allWished', label: 'Jede Person hat mindestens einen Wunsch geschrieben', points: 50, kind: 'manual', perPerson: true },
      { id: 'format', label: 'Format „Ich wünsche mir, dass wir …“', points: 30, kind: 'manual', rule: 'Die Mehrheit der Wünsche ist so formuliert.' },
      { id: 'allVoted', label: 'Alle haben abgestimmt', points: 30, kind: 'manual', perPerson: true },
      { id: 'top3', label: 'Top 3 auf dem Schlitten', points: 80, kind: 'manual', rule: 'Drei Wünsche eindeutig markiert.' },
      { id: 'inOurHands', label: 'Mindestens ein Wunsch liegt in der Hand des Teams', points: 50, kind: 'manual', rule: 'Das Team kann ihn ohne Erlaubnis von außen umsetzen.' },
      { id: 'timebox', label: 'Timebox gehalten', points: 40, kind: 'timebox' },
    ],
  },
  {
    id: 'surprise',
    kind: 'surprise',
    title: 'Überraschungskarte',
    emoji: '🃏',
    plannedMinutes: 2,
    image: 'img/surprise.webp',
    teaser: '???',
    story: 'Achtung, eine Überraschung vom Nordpol! 60 Sekunden für eine gemeinsame Antwort.',
    moderation: 'Karte ziehen. 60 Sekunden für EINE gemeinsame Antwort, der das Team zustimmt. Bei Zeitverzug überspringen (Kürzungsregel 1).',
    steps: [{ id: 'card', title: 'Karte & Antwort', minutes: 1 }],
    keystones: [
      { id: 'answered', label: 'Gemeinsame Antwort in 60 Sekunden', points: 50, kind: 'manual', rule: 'Eine Antwort, der das Team zustimmt, bevor der Timer abläuft.' },
    ],
  },
  {
    id: 'm4',
    kind: 'santa',
    title: 'Secret Santa Power-up',
    emoji: '🎁',
    plannedMinutes: 10,
    meterAfter: 80,
    image: 'img/m4.webp',
    voice: 'audio/voice-m4.mp3',
    teaser: 'Die Elfen brauchen neue Energie …',
    story:
      'Die Elfen brauchen neue Energie, und die beste Energie ist Wertschätzung! Das Los entscheidet, wen ihr beschenkt. Überreicht ein imaginäres Geschenk, das eine Stärke würdigt, und sagt, WANN ihr diese Stärke erlebt habt. Wird jede Person beschenkt, gibt es ein POWER-UP für die letzte Mission!',
    moderation:
      'Beispiel: „Ich schenke dir einen Kompass, weil du uns im Sprint-Planning Orientierung gegeben hast, als wir uns verrannt hatten.“ Übergaben in der Reihenfolge der Auslosung abhaken.',
    tips: [
      'Bei 8 Personen knapp: ca. 45 Sek. pro Übergabe, ggf. Kürzungsregel 3 (ein Satz).',
      'Stille → selbst vormachen (symbolisch das ganze Team beschenken).',
    ],
    steps: [
      { id: 'draw', title: 'Auslosung', minutes: 1 },
      { id: 'think', title: 'Überlegen', minutes: 1.5 },
      { id: 'handover', title: 'Geschenke überreichen', minutes: 6.5 },
    ],
    keystones: [
      { id: 'allGifted', label: 'Jede Person wurde beschenkt → ⚡ Power-up', points: 80, kind: 'auto', perPerson: true },
      { id: 'concrete', label: 'Geschenke mit konkreter Situation begründet', points: 40, kind: 'manual', rule: 'Die meisten Geschenke nennen eine konkrete Situation.' },
      { id: 'timebox', label: 'Timebox gehalten', points: 30, kind: 'timebox' },
    ],
  },
  {
    id: 'm5',
    kind: 'mission',
    title: 'Der Weihnachtsrettungsplan',
    emoji: '⭐',
    plannedMinutes: 15,
    meterAfter: 100,
    multiplierWithPowerUp: 1.5,
    image: 'img/m5.webp',
    voice: 'audio/voice-m5.mp3',
    teaser: 'Santa braucht einen Plan …',
    story:
      'Santa fragt: „Was macht ihr künftig anders, damit Weihnachten nicht wieder in Gefahr ist?“ Nehmt EINEN Wunsch vom Schlitten und macht daraus ein Experiment für die nächsten zwei Sprints. Lieber ein kleiner, überprüfbarer Schritt als zehn gute Vorsätze!',
    moderation:
      'Ganzes Team gemeinsam vor dem Christmas Promise (Flipchart): Problem · Ziel · Experiment · Erfolg · Verantwortlich · Review-Termin. Ein Teammitglied schreibt mit, du stellst die Fragen. Diese Mission wird NIE gekürzt.',
    tips: [
      'Zu groß → „Was wäre die kleinste Version, die wir nächste Woche ausprobieren können?“',
      'Nicht messbar → „Woran würdet ihr in zwei Sprints merken, dass es besser ist?“',
      'Weihnachtsferien: „Start nächste Woche“ = erster Arbeitstag nach den Ferien.',
    ],
    steps: [
      { id: 'choose', title: 'Wunsch auswählen', minutes: 4, prompt: 'Welchen Wunsch vom Schlitten machen wir wahr?\nJede Person: 1 Punkt auf einen der drei Wünsche. Dann Daumen-Check.' },
      {
        id: 'problem',
        title: 'Problem & Ziel',
        minutes: 3,
        prompt: 'Gemeinsam am Christmas Promise – eine Person schreibt mit.\n❓ Problem: Was genau läuft heute schief?\n🎯 Ziel: Wie sähe es gut aus?',
        example: '„Stories warten tagelang auf Review.“ → „Reviews passieren am selben Tag.“',
      },
      {
        id: 'experiment',
        title: 'Experiment & Erfolg',
        minutes: 5,
        prompt: '🧪 Experiment: Was tun wir ab nächster Woche konkret anders? „Wir …“\n📏 Erfolg: Woran sehen wir in zwei Sprints, dass es wirkt?',
        example: '„Nach dem Daily schauen wir zuerst offene Reviews an.“ → „Keine Story wartet länger als einen Tag auf Review.“',
      },
      { id: 'owner', title: 'Verantwortung & Termin', minutes: 2, prompt: 'Wer achtet auf die Umsetzung? Wann schauen wir wieder drauf?\nDann Daumen-Check: Können alle damit leben?' },
    ],
    keystones: [
      { id: 'problem', label: 'Problem beschrieben', points: 30, kind: 'manual', rule: 'Feld ausgefüllt, bezieht sich auf M1–M3.' },
      { id: 'experiment', label: 'Experiment formuliert', points: 50, kind: 'manual', rule: 'Konkrete Handlung („Wir machen X“), kein Ziel.' },
      { id: 'measurable', label: 'Erfolg messbar/beobachtbar', points: 50, kind: 'manual', rule: 'Eine außenstehende Person könnte nach zwei Sprints prüfen, ob es gewirkt hat.' },
      { id: 'owner', label: 'Verantwortliche Person benannt', points: 40, kind: 'manual', rule: 'Eine Person, nicht „alle“.' },
      { id: 'review', label: 'Review-Termin festgelegt', points: 40, kind: 'manual', rule: 'Konkretes Datum oder konkrete Retro.' },
      { id: 'startSoon', label: 'Start spätestens nächste Woche', points: 30, kind: 'manual', rule: 'Erster Schritt ist klar und beginnt in ≤ 7 Arbeitstagen.' },
      { id: 'consensus', label: 'Alle stimmen zu', points: 40, kind: 'manual', perPerson: true, rule: 'Daumen-Check, keiner unten.' },
      { id: 'timebox', label: 'Timebox gehalten', points: 40, kind: 'timebox' },
    ],
  },
  {
    id: 'finale',
    kind: 'finale',
    title: 'Christmas Saved!',
    emoji: '🏆',
    plannedMinutes: 8,
    image: 'img/finale.webp',
    voice: 'audio/voice-finale.mp3',
    teaser: 'Das große Finale',
    story:
      'MISSION ACCOMPLISHED! Die Geschenkfabrik hat ihre Engpässe erkannt, die Rentiere arbeiten besser zusammen, und die Prioritäten sind klarer. Dank euch ist Weihnachten gerettet! Merry Christmas!',
    moderation:
      'Vor dem Ranking: „Ihr habt Weihnachten gerettet. Aber wusstet ihr, dass ihr nicht das einzige Rescue Team seid? Schauen wir mal, wo ihr steht …“ Zum Schluss das Nordpol-Schweigegelübde.',
    steps: [
      { id: 'accomplished', title: 'Mission Accomplished', minutes: 1 },
      { id: 'checkout', title: 'Check-out', minutes: 3 },
      { id: 'summary', title: 'Bilanz', minutes: 1 },
      { id: 'ranking', title: 'Ranking', minutes: 2 },
      { id: 'end', title: 'Abschluss', minutes: 1 },
    ],
    keystones: [
      { id: 'checkout', label: 'Jede Person hat am Check-out teilgenommen', points: 50, kind: 'manual', perPerson: true },
      { id: 'streak', label: 'Serienbonus „Rentier-Formation“: alle Timeboxen gehalten', points: 100, kind: 'auto' },
    ],
  },
];

export const RIDDLE: Riddle = {
  title: 'Die Nachtschicht',
  text: 'Elf Pepe hat in einer Nacht 500 Geschenke fertig verpackt. Am nächsten Morgen musste er alle wieder auspacken.',
  hints: ['An der Verpackung war nichts falsch.', 'Am nächsten Morgen wäre noch ein Schritt gekommen.'],
  solution:
    'Er hatte die Spielsachen verpackt, bevor die Qualitätsprüfung sie getestet hatte – und in keinem waren Batterien.',
  solvedWhen: 'Sinngemäß „Es fehlte ein Test/Prüfschritt vor dem Verpacken“. Die Batterien müssen nicht erraten werden.',
  transition:
    '„Fertig ist eben nicht gleich fertig. Wie war das eigentlich bei euch im letzten Sprint? Genau das schauen wir uns jetzt in der Geschenkfabrik an.“',
};

export const BONUS_RIDDLE: Riddle = {
  title: 'Die doppelte Werkstatt',
  text: 'In diesem Jahr arbeiteten doppelt so viele Elfen in der Werkstatt wie im Vorjahr. Trotzdem wurden weniger Geschenke fertig.',
  hints: [],
  solution:
    'Die neuen Elfen kamen erst im Dezember. Die erfahrenen Elfen waren den ganzen Monat damit beschäftigt, sie einzuarbeiten.',
  solvedWhen: 'Sinngemäß „Die Erfahrenen mussten die Neuen einarbeiten“.',
};

export const HINT_COST = 30;
export const MAX_HINTS = 2;

export const SURPRISE_TASK = '⏱️ Einigt euch in 60 Sekunden auf EINE Antwort: Wie macht ihr das im echten Sprint?';

export const SURPRISE_CARDS = [
  { emoji: '🎅', text: 'Santa ändert mitten im Sprint die Prioritäten! Wie geht ihr damit um?' },
  { emoji: '🧝', text: 'Ein Elf fällt kurzfristig eine Woche aus! Wie verteilt ihr seine Arbeit?' },
  { emoji: '🎁', text: 'Eure Arbeit hängt bei einem anderen Team fest! Was tut ihr als Erstes?' },
  { emoji: '🦌', text: 'Rudolph hat mitten im Sprint eine bessere Idee als euer Plan! Wie entscheidet ihr, ob ihr umschwenkt?' },
];

export const GIFTS = [
  { emoji: '🧭', name: 'Kompass', strength: 'uns Orientierung gibst' },
  { emoji: '🔋', name: 'Powerbank', strength: 'Energie ins Team bringst' },
  { emoji: '🛡️', name: 'Schutzschild', strength: 'uns vor unnötigem Druck schützt' },
  { emoji: '🔦', name: 'Taschenlampe', strength: 'Licht in unklare Themen bringst' },
  { emoji: '🧰', name: 'Werkzeugkasten', strength: 'für jedes Problem eine Lösung hast' },
  { emoji: '🌉', name: 'Brücke', strength: 'Menschen und Teams verbindest' },
  { emoji: '🔍', name: 'Lupe', strength: 'die wichtigen Details siehst' },
  { emoji: '⚓', name: 'Anker', strength: 'ruhig bleibst, wenn es stürmt' },
  { emoji: '🎺', name: 'Trompete', strength: 'Dinge offen ansprichst' },
  { emoji: '🧩', name: 'Puzzlestück', strength: 'alles zusammenfügst' },
  { emoji: '☕', name: 'Thermoskanne', strength: 'für Wärme und gute Stimmung sorgst' },
  { emoji: '🗺️', name: 'Landkarte', strength: 'das große Ganze im Blick behältst' },
];

export const CHECKOUT_PROMPTS = [
  'Ich bin stolz auf unser Team, weil …',
  'Mein größtes Geschenk dieses Jahr war …',
  'Im nächsten Jahr freue ich mich auf …',
];

export const BADGES: Record<string, { emoji: string; name: string; description: string; title: string }> = {
  masterplan: { emoji: '⭐', name: 'Meisterplan', description: 'Alle Keystones in Mission 5', title: 'Die Rettungsplaner' },
  punctual: { emoji: '⏱️', name: 'Punktlandung', description: 'Alle Timeboxen gehalten', title: 'Die Pünktlichen Rentiere' },
  alliance: { emoji: '🧝', name: 'Elfen-Allianz', description: 'Alle „Jede Person …“-Keystones erfüllt', title: 'Die Elfen-Allianz' },
  detectives: { emoji: '🔍', name: 'Meisterdetektive', description: 'Rätsel ohne Hinweis gelöst', title: 'Die Nordpol-Detektive' },
  sleigh: { emoji: '🛷', name: 'Schlitten voll beladen', description: 'Alle Keystones in Mission 3', title: 'Die Schlittenlader' },
  powerup: { emoji: '⚡', name: 'Power-up', description: 'Secret Santa vollständig', title: 'Die Herzenswärmer' },
};
/** Order decides the team title (first earned badge wins). */
export const TITLE_PRIORITY = ['masterplan', 'punctual', 'alliance', 'detectives', 'sleigh', 'powerup'];
export const DEFAULT_TITLE = 'Die Weihnachtsretter';

export const ELF_NAME_PARTS = {
  first: ['Zimt', 'Glitzer', 'Lebkuchen', 'Funkel', 'Schnee', 'Tannen', 'Marzipan', 'Glöckchen', 'Sternen', 'Punsch', 'Keks', 'Frost'],
  second: ['zapfen', 'bart', 'nase', 'mütze', 'flocke', 'socke', 'herz', 'schweif', 'zwerg', 'glanz', 'knopf', 'zauber'],
};
