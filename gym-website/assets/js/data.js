/* ==========================================================================
   AURA – zentrale Inhalte & Konfiguration
   --------------------------------------------------------------------------
   Alles, was sich regelmäßig ändert (Kontakt, Öffnungszeiten, Tarife, Kurse,
   Kursplan, FAQ), steht hier. Die Seiten lesen diese Datei und bauen die
   Inhalte daraus. Später kann dieses Objekt 1:1 durch eine API / ein CMS
   (z. B. JSON-Endpunkt, Headless-CMS, Eversports/Magicline-Export) ersetzt werden.
   ========================================================================== */
window.AURA = {
  brand: {
    name: "AURA",
    claim: "Studio für Kraft & Balance",
    legal: "AURA Studio GmbH",
  },

  contact: {
    street: "Musterstraße 12",
    zip: "73430",
    city: "Aalen",
    phone: "+49 7361 000000",
    phoneDisplay: "07361 000 000",
    email: "hallo@aura-studio.de",
    instagram: "https://instagram.com/",
    mapsUrl: "https://maps.google.com/?q=Aalen",
  },

  // 0 = Sonntag … 6 = Samstag. Mehrere Zeitfenster pro Tag möglich.
  hours: {
    1: [["08:30", "21:30"]],
    2: [["08:30", "12:00"], ["15:00", "21:30"]],
    3: [["08:30", "21:30"]],
    4: [["08:30", "12:00"], ["15:00", "21:30"]],
    5: [["08:30", "21:30"]],
    6: [["10:00", "15:00"]],
    0: [["10:00", "15:00"]],
  },

  // Typische Auslastung (0–100) je Stunde – Demo-Werte.
  // Produktiv: durch Check-in-Zahlen aus der Zutrittssoftware ersetzen.
  occupancyProfile: {
    weekday: { 8: 25, 9: 45, 10: 55, 11: 40, 12: 20, 13: 15, 14: 20, 15: 35, 16: 55, 17: 80, 18: 92, 19: 78, 20: 50, 21: 25 },
    weekend: { 10: 40, 11: 60, 12: 65, 13: 50, 14: 30 },
    capacity: 60,
  },

  // Tarife – Preise sind Platzhalter, bitte anpassen.
  plans: [
    {
      id: "flex",
      name: "Flex",
      tagline: "Monatlich kündbar",
      price: { flex: 59, m12: 49, m24: 44 },
      features: ["Kraft-Ausdauer-Zirkel", "Freie Trainingsfläche", "Einweisung & Trainingsplan", "Körperanalyse alle 3 Monate"],
      excluded: ["Kursprogramm", "Sauna"],
    },
    {
      id: "balance",
      name: "Balance",
      tagline: "Unser Bestseller",
      highlight: true,
      price: { flex: 79, m12: 69, m24: 62 },
      features: ["Alles aus Flex", "14 Kurse pro Woche – unbegrenzt", "Sauna inklusive", "Körperanalyse jeden Monat", "Getränke-Flatrate"],
      excluded: [],
    },
    {
      id: "premium",
      name: "Premium",
      tagline: "Rundum begleitet",
      price: { flex: 129, m12: 115, m24: 105 },
      features: ["Alles aus Balance", "4 Reformer-Sessions / Monat", "2 Personal-Trainings / Monat", "Ernährungs-Coaching", "Gästeschein: 1 Begleitung / Monat"],
      excluded: [],
    },
  ],
  terms: {
    flex: { label: "Flex", note: "monatlich kündbar", months: 1 },
    m12: { label: "12 Monate", note: "danach monatlich kündbar", months: 12 },
    m24: { label: "24 Monate", note: "danach monatlich kündbar", months: 24 },
  },
  starterFee: 39, // Startpaket (Chipkarte, Einweisung, Analyse)
  addons: [
    { id: "reformer", name: "Reformer-Zehnerkarte anteilig", price: 25, desc: "10 Sessions am Digital Reformer, auf 6 Monate verteilt" },
    { id: "pt", name: "Personal Training Plus", price: 49, desc: "2 zusätzliche 1:1-Einheiten im Monat" },
    { id: "drinks", name: "Getränke-Flatrate", price: 9, desc: "Mineralgetränke & Proteinshakes", notIn: ["balance", "premium"] },
    { id: "sauna", name: "Sauna", price: 12, desc: "Finnische Sauna, 75 °C", notIn: ["balance", "premium"] },
  ],

  categories: {
    kraft: "Kraft",
    beweglichkeit: "Beweglichkeit",
    entspannung: "Entspannung",
    cardio: "Cardio",
  },

  courses: [
    { id: "body-workout", name: "Body Workout", cat: "kraft", level: "Alle Level", duration: 45, desc: "Ganzkörperkraft mit Kurzhanteln und eigenem Körpergewicht." },
    { id: "formen", name: "Formen & Straffen", cat: "kraft", level: "Einsteiger", duration: 45, desc: "Gezielt Bauch, Beine, Po – ruhig angeleitet, sauber ausgeführt." },
    { id: "pilates", name: "Pilates", cat: "kraft", level: "Alle Level", duration: 50, desc: "Starke Körpermitte, aufrechte Haltung, kontrollierte Bewegung." },
    { id: "zirkel", name: "Vital Zirkel", cat: "kraft", level: "Alle Level", duration: 35, desc: "Kraft & Ausdauer am Gerätezirkel, Trainerin immer dabei." },
    { id: "mobility", name: "Mobility", cat: "beweglichkeit", level: "Alle Level", duration: 45, desc: "Gelenke öffnen, Bewegungsumfang zurückgewinnen." },
    { id: "fascial", name: "Fascial Stretch", cat: "beweglichkeit", level: "Alle Level", duration: 45, desc: "Faszien lösen mit Rolle, Ball und langen Dehnungen." },
    { id: "ruecken", name: "Rücken & Gelenke", cat: "beweglichkeit", level: "Einsteiger", duration: 45, desc: "Für alle mit Verspannungen, Rückenschmerzen oder nach Pausen." },
    { id: "medical-yoga", name: "Medical Yoga", cat: "beweglichkeit", level: "Einsteiger", duration: 60, desc: "Yoga mit therapeutischem Fokus auf Nacken, Rücken, Hüfte." },
    { id: "body-mind", name: "Body & Mind", cat: "entspannung", level: "Alle Level", duration: 60, desc: "Atmung, ruhige Bewegung, Tiefenentspannung." },
    { id: "face-yoga", name: "Gesichtsyoga", cat: "entspannung", level: "Alle Level", duration: 30, desc: "Übungen für Gesichtsmuskulatur und Entspannung." },
    { id: "brain", name: "Brain Balance", cat: "entspannung", level: "Alle Level", duration: 45, desc: "Koordination und Konzentration – spielerisch trainiert." },
    { id: "morning", name: "Morning Mix", cat: "cardio", level: "Alle Level", duration: 45, desc: "Wach werden: Kreislauf, Kraft, Dehnung in einer Stunde." },
    { id: "step", name: "Step & Tone", cat: "cardio", level: "Fortgeschritten", duration: 45, desc: "Step-Choreografie kombiniert mit Kraftintervallen." },
    { id: "dance", name: "Cardio Dance Mix", cat: "cardio", level: "Alle Level", duration: 45, desc: "Tanzen, schwitzen, lachen – ohne Vorkenntnisse." },
  ],

  // Wochenplan: day 1 = Montag … 0 = Sonntag
  schedule: [
    { day: 1, time: "09:00", course: "morning", coach: "Lena", room: "Studio 1", spots: 14 },
    { day: 1, time: "10:15", course: "ruecken", coach: "Maren", room: "Studio 2", spots: 12 },
    { day: 1, time: "17:30", course: "body-workout", coach: "Lena", room: "Studio 1", spots: 16 },
    { day: 1, time: "18:45", course: "pilates", coach: "Sophie", room: "Studio 2", spots: 12 },
    { day: 1, time: "20:00", course: "body-mind", coach: "Anja", room: "Studio 2", spots: 14 },
    { day: 2, time: "09:00", course: "zirkel", coach: "Maren", room: "Zirkel", spots: 8 },
    { day: 2, time: "10:15", course: "medical-yoga", coach: "Anja", room: "Studio 2", spots: 12 },
    { day: 2, time: "17:30", course: "dance", coach: "Jule", room: "Studio 1", spots: 18 },
    { day: 2, time: "18:45", course: "fascial", coach: "Sophie", room: "Studio 2", spots: 12 },
    { day: 3, time: "09:00", course: "formen", coach: "Lena", room: "Studio 1", spots: 14 },
    { day: 3, time: "10:15", course: "face-yoga", coach: "Anja", room: "Studio 2", spots: 10 },
    { day: 3, time: "17:30", course: "step", coach: "Jule", room: "Studio 1", spots: 16 },
    { day: 3, time: "18:45", course: "mobility", coach: "Maren", room: "Studio 2", spots: 12 },
    { day: 3, time: "20:00", course: "pilates", coach: "Sophie", room: "Studio 2", spots: 12 },
    { day: 4, time: "09:00", course: "morning", coach: "Jule", room: "Studio 1", spots: 14 },
    { day: 4, time: "10:15", course: "brain", coach: "Anja", room: "Studio 2", spots: 12 },
    { day: 4, time: "17:30", course: "zirkel", coach: "Maren", room: "Zirkel", spots: 8 },
    { day: 4, time: "18:45", course: "body-workout", coach: "Lena", room: "Studio 1", spots: 16 },
    { day: 5, time: "09:00", course: "ruecken", coach: "Maren", room: "Studio 2", spots: 12 },
    { day: 5, time: "10:15", course: "pilates", coach: "Sophie", room: "Studio 2", spots: 12 },
    { day: 5, time: "17:30", course: "dance", coach: "Jule", room: "Studio 1", spots: 18 },
    { day: 5, time: "18:45", course: "body-mind", coach: "Anja", room: "Studio 2", spots: 14 },
    { day: 6, time: "10:30", course: "mobility", coach: "Lena", room: "Studio 2", spots: 12 },
    { day: 6, time: "12:00", course: "zirkel", coach: "Maren", room: "Zirkel", spots: 8 },
    { day: 0, time: "10:30", course: "medical-yoga", coach: "Anja", room: "Studio 2", spots: 12 },
    { day: 0, time: "12:00", course: "fascial", coach: "Sophie", room: "Studio 2", spots: 12 },
  ],

  testimonials: [
    { quote: "Ich habe zum ersten Mal ein Studio gefunden, in dem ich nicht das Gefühl habe, mithalten zu müssen. Nach drei Monaten sind die Rückenschmerzen weg.", name: "Sabine K.", meta: "Mitglied seit 2024" },
    { quote: "Der Zirkel passt in meine Mittagspause. 35 Minuten, danach Sauna – das ist mein fester Termin unter der Woche.", name: "Martina R.", meta: "Mitglied seit 2023" },
    { quote: "Die Trainerinnen kennen meinen Namen und mein Ziel. Das macht den Unterschied zu jedem großen Studio, in dem ich vorher war.", name: "Cornelia W.", meta: "Mitglied seit 2025" },
  ],

  faq: [
    { q: "Kann ich vor dem Vertrag kostenlos trainieren?", a: "Ja. Das Probetraining dauert etwa 60 Minuten: kurzes Gespräch, Körperanalyse, eine Runde am Zirkel und ein Kurs nach Wahl. Es kostet nichts und endet ohne Vertrag." },
    { q: "Wie kündige ich?", a: "Flex-Tarife sind monatlich kündbar. Bei 12 und 24 Monaten endet die Erstlaufzeit automatisch, danach ist der Vertrag ebenfalls monatlich kündbar. Kündigen geht online über den Kündigungsbutton im Footer, per E-Mail oder am Empfang." },
    { q: "Was ist im Startpaket enthalten?", a: "Chipkarte für den Zirkel, persönliche Einweisung, Körperanalyse und dein erster Trainingsplan. Einmalig 39 €." },
    { q: "Kann ich meine Mitgliedschaft pausieren?", a: "Bei Krankheit, Schwangerschaft oder Umzug pausierst du kostenfrei. Mit Nachweis, ohne Diskussion." },
    { q: "Brauche ich Vorkenntnisse für Kurse?", a: "Nein. Jeder Kurs hat eine Level-Angabe, und die Trainerinnen zeigen leichtere und schwerere Varianten." },
    { q: "Bezuschusst meine Krankenkasse das Training?", a: "Ausgewählte Präventionskurse sind nach § 20 SGB V zertifiziert. Viele Kassen erstatten 75–100 % der Kursgebühr. Wir stellen dir die Teilnahmebescheinigung aus." },
  ],
};
