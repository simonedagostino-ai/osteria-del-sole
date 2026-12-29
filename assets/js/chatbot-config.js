/* Assistente informativo statico — configurazione Osteria del Sole */
window.CHATBOT_CONFIG = {
  business: {
    name: "Osteria del Sole",
    tagline: "Cucina italiana · dal 1998",
    avatar: "O",
    category: "Ristorante",
    phone: "+39 02 1234 5678",
    email: "info@osteriadelsole.it",
    address: "Via Roma 12, 20121 Milano (MI)",
    hours: {
      monday: "Lunedì: 12:00 - 14:30 / 19:00 - 23:00",
      tuesdayToSaturday: "Martedì - Sabato: 12:00 - 14:30 / 19:00 - 23:00",
      sunday: "Domenica: 12:00 - 15:00 / sera chiuso"
    }
  },
  appearance: {
    primaryColor: "#111111",
    accentColor: "#D4AF37",
    textColor: "#111111",
    linkColor: "#8C6B20",
    botBubbleBg: "#F4F0E6",
    userBubbleBg: "#F5D76E",
    position: "bottom-right",
    borderRadius: 16,
    soundEnabled: false,
    avatarStyle: "monogram",
    fontFamily: "Jost, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
  },
  texts: {
    welcomeMessage: "Buongiorno. Sono l’assistente informativo dell’<strong>Osteria del Sole</strong>.<br>Come posso esserLe utile?",
    placeholderText: "Scriva qui la Sua domanda…",
    fallbackMessage: "Mi dispiace, non dispongo di un’informazione verificata su questo argomento. Selezioni una delle voci qui sotto.",
    quickPromptTitle: "Come posso assisterLa:",
    onlineBadgeText: "Assistente informativo"
  },
  quickTopics: [
    { id: "orari", label: "Orari", ruleId: "hours" },
    { id: "menu", label: "Menu", ruleId: "menu" },
    { id: "prenotazione", label: "Richiesta tavolo", ruleId: "reservation" },
    { id: "indirizzo", label: "Indirizzo", ruleId: "location" },
    { id: "contatti", label: "Contatti", ruleId: "contacts" }
  ],
  rules: [
    {
      id: "hours",
      category: "Orari",
      questions: ["Quali sono gli orari?", "A che ora aprite?", "Siete aperti oggi?", "Quando chiudete?"],
      keywords: ["orari", "orario", "apertura", "chiusura", "aperti", "chiuso", "giorni"],
      synonyms: ["lunedì", "domenica", "mattina", "sera", "pranzo"],
      answer: "<strong>Orari dell’Osteria del Sole:</strong><br>• Lunedì - Venerdì: 12:00 - 14:30 / 19:00 - 23:00<br>• Sabato: 12:00 - 15:00 / 19:00 - 23:30<br>• Domenica: 12:00 - 15:00, sera chiuso<br><br>Gli orari possono variare nei giorni festivi: per conferme è consigliabile contattare la sala."
    },
    {
      id: "menu",
      category: "Menu",
      questions: ["Cosa c'è nel menu?", "Quali piatti avete?", "Posso vedere la carta?", "Che aperitivi avete?"],
      keywords: ["menu", "carta", "piatti", "cucina", "aperitivi", "bevande", "dolci", "antipasti", "primi", "secondi"],
      synonyms: ["mangiare", "bere", "portate"],
      answer: "La carta comprende antipasti, primi, secondi, dolci, bevande e aperitivi. Può consultare le sezioni <a href=\"#menu\">Menu</a> e <a href=\"#bar\">Bar 3D</a>."
    },
    {
      id: "reservation",
      category: "Prenotazioni",
      questions: ["Come prenoto un tavolo?", "Vorrei prenotare", "Posso riservare un tavolo?"],
      keywords: ["prenotazione", "prenotare", "tavolo", "riservare", "riserva"],
      synonyms: ["posto", "cena", "pranzo"],
      answer: "Può usare il <a href=\"#prenota\">modulo di richiesta del tavolo</a>: il sito prepara l’email con i Suoi dati, che potrà controllare e inviare dal suo Gmail. In alternativa può chiamare il <a href=\"tel:+390212345678\">02 1234 5678</a>."
    },
    {
      id: "location",
      category: "Posizione",
      questions: ["Dove si trova il ristorante?", "Qual è l'indirizzo?", "Come raggiungervi?"],
      keywords: ["indirizzo", "dove", "trovate", "posizione", "via", "mappa", "raggiungere"],
      synonyms: ["strada", "metro", "fermata"],
      answer: "L’Osteria del Sole si trova in Via Roma 12, 20121 Milano (MI), a 2 minuti dalla fermata della metro. Nella sezione <a href=\"#contatti\">Contatti</a> trova la mappa e il pulsante per aprirla in Google Maps."
    },
    {
      id: "contacts",
      category: "Contatti",
      questions: ["Come posso contattarvi?", "Qual è il numero di telefono?", "Avete una email?"],
      keywords: ["contatti", "telefono", "numero", "chiamare", "email"],
      synonyms: ["recapito", "contattare"],
      answer: "Telefono: <a href=\"tel:+390212345678\">02 1234 5678</a><br>Email: <a href=\"mailto:info@osteriadelsole.it\">info@osteriadelsole.it</a>"
    },
    {
      id: "allergens",
      category: "Allergeni",
      questions: ["Quali sono gli allergeni?", "Avete piatti senza glutine?", "Ci sono opzioni vegane?"],
      keywords: ["glutine", "celiaci", "vegano", "vegetariano", "latte", "lattosio", "allergeni", "intolleranze"],
      synonyms: ["intollerante", "allergia", "dieta"],
      answer: "Le consigliamo di indicare allergie e intolleranze nel campo dedicato del modulo di prenotazione: la sala conferma ingredienti e allergeni con la cucina prima dell’ordine."
    }
  ],
  settings: {
    fuzzyTolerance: true,
    minScoreThreshold: 15,
    typingDelayMs: 380,
    persistSession: true
  }
};
