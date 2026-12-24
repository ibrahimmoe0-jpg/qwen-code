'use strict';
// ---------- chapters ----------
const SAGAS = [
  {
    name: 'Prologue',
    place: "King Kai's Planet",
    theme: 'kingkai',
    tier: 0,
    tutorial: true,
    layout: [
      '44444444444444444444',
      '40000000000000000004',
      '40000000000000000004',
      '40000003333330000004',
      '40000003300330000004',
      '40000003300330000004',
      '40000003333330000004',
      '40000000000000000004',
      '40020000000000000204',
      '40000000000000000004',
      '40000000000000000004',
      '40000020000000200004',
      '40000000000000000004',
      '44444444444444444444',
    ],
    spawn: [3, 10],
    bossPt: [16, 10],
    roster: {},
    bosses: ['beerus1'],
    intro: [
      [
        'kingkai',
        'Goku, you have trained on my planet since the fight with Majin Buu. Before anything else happens, let us run through the basics.',
      ],
      ['goku', 'Sure thing, King Kai. Where do we start?'],
    ],
    tutDone: [
      [
        'kingkai',
        'That is everything I can teach you. The rest is... wait. Do you feel that? Something enormous is coming this way.',
      ],
      [
        'goku',
        'Yeah. And it is not angry. It is curious. Let us go say hello!',
      ],
    ],
    bossTalk: {
      beerus1: [
        [
          'beerus',
          'So you are the Saiyan who beat the pink monster. I dreamed of a Super Saiyan God. Is that you?',
        ],
        [
          'goku',
          'Never heard of one. But if you want a fight, I am already warmed up!',
        ],
        [
          'kingkai',
          'Goku, NO! That is Lord Beerus, the God of Destruction! Just survive!',
        ],
      ],
    },
    surviveTalk: [
      [
        'beerus',
        'Super Saiyan 3, and that is all you have? Disappointing. I will look for this god on Earth.',
      ],
      [
        'kingkai',
        'He flicked you across the planet with one finger... Goku, please stay here.',
      ],
    ],
    outro: [
      [
        'goku',
        "No way. Bulma's party is today, and he is headed straight for it.",
      ],
      ['kingkai', 'Then at least go in with a plan! ...He is already gone.'],
    ],
  },
  {
    name: 'Battle of Gods',
    place: 'Capsule Corp Cruise Ship',
    theme: 'party',
    tier: 0,
    mw: 36,
    mh: 26,
    roster: { pilaf: 3, shu: 5, mai: 4, scuttler: 3 },
    reinforce: { shu: 3, mai: 2 },
    bosses: ['beerus'],
    intro: [
      ['beerus', 'Earthlings. Which one of you is the Super Saiyan God?'],
      [
        'goku',
        "Hold on, Beerus! I followed you from King Kai's planet. Give me a minute to clear out these thieves.",
      ],
      [
        'bulma',
        "Goku, you're late! The Pilaf Gang is stealing the food while the God of Destruction judges my pudding.",
      ],
      [
        'vegeta',
        "Kakarot! Don't you dare lose to that cat in front of Bulma's guests.",
      ],
    ],
    midTalk: [
      [
        'bulma',
        "Goku, forget the thieves for a second. Beerus just found out we're out of pudding, and his aura is turning the deck red.",
        () => danceScene(0),
      ],
      [
        'vegeta',
        '...Fine. FINE. Lord Beerus! Over here! The prince of all Saiyans has prepared a... performance for you.',
        () => danceScene(1),
      ],
      [
        'beerus',
        'What is he doing? Whis, is this a mortal ritual? Is he challenging me?',
        () => danceScene(2),
      ],
      [
        'whis',
        'I believe it is called embarrassment, my lord. Do keep watching. Your ki has already settled.',
      ],
      [
        'goku',
        'Vegeta... I am going to remember this for the rest of my life.',
      ],
      [
        'vegeta',
        'Say one word, Kakarot, and I bury you next to the pudding. Now finish those thieves before he gets bored!',
      ],
    ],
    bossTalk: {
      beerus: [
        ['beerus', 'Pathetic. Show me the god, or I destroy this planet.'],
        ['goku', 'Vegeta, Gohan, Trunks, Goten... lend me your power!'],
      ],
    },
    outro: [
      [
        'beerus',
        "Not bad, for a mortal. I'll take a nap before I destroy anything.",
      ],
      ['whis', 'Son Goku, come train with me. There is far more to learn.'],
    ],
  },
  {
    name: "Whis's Training",
    place: "Beerus's World",
    theme: 'beerus',
    tier: 1,
    mw: 34,
    mh: 26,
    roster: { phantom: 8, sellsword: 2, gunner: 2 },
    reinforce: { phantom: 4 },
    bosses: ['vegeta'],
    intro: [
      [
        'whis',
        "Welcome to Lord Beerus's world. These ki phantoms copy your every move. Beat them without thinking.",
      ],
      [
        'vegeta',
        "I have been here for months, Kakarot. Don't expect me to carry you.",
      ],
      ['goku', 'Months? Then show me what you learned, Vegeta!'],
    ],
    midTalk: [
      [
        'whis',
        'Better. You still move a moment after you decide to move. Close that gap.',
      ],
      [
        'beerus',
        'Keep it down out there. Some of us are trying to sleep for a century.',
      ],
    ],
    bossTalk: {
      vegeta: [
        ['vegeta', 'Enough warm-ups. You and me, Kakarot. No gods, no tricks.'],
        ['goku', "Heh. I was hoping you'd say that."],
      ],
    },
    outro: [
      ['whis', 'A fine spar. Your ki control has improved by a fingernail.'],
      [
        'whis',
        'One more thing. A Frieza Force ship entered the Earth system this morning.',
      ],
    ],
    reward: {
      maxKi: 20,
      by: 'whis',
      msg: 'Your ki reserves have grown from the training. Maximum ki +20.',
    },
  },
  {
    name: "Resurrection 'F'",
    place: 'Northern Wastelands',
    theme: 'ice',
    tier: 1,
    mw: 40,
    mh: 30,
    hero: 'gohan',
    roster: { soldier: 9, tagoma: 3, shisami: 2, brute: 1 },
    reinforce: { soldier: 6, tagoma: 2 },
    bosses: ['friezagohan', 'friezabase', 'frieza'],
    intro: [
      [
        'piccolo',
        "Gohan! Frieza's ship just set down in the wastes, and your father and Vegeta are still off training with Whis.",
      ],
      [
        'gohan',
        "Then it's up to us. Keep the soldiers away from the city. I'll take the front line.",
      ],
      ['sorbet', 'Lord Frieza has returned! A thousand soldiers — attack!'],
    ],
    midTalk: [
      ['sorbet', 'Tagoma! Shisami! Stop toying with them and finish it!'],
      [
        'gohan',
        "Where is Frieza? I can feel him close by, and he hasn't lifted a finger.",
      ],
    ],
    bossTalk: {
      friezagohan: [
        [
          'friezagohan',
          'So you are the boy from Namek. You have grown. It changes nothing.',
        ],
        ['gohan', 'Frieza. You should have stayed where they put you.'],
        [
          'friezagohan',
          'Last thirty seconds against me, boy, and I might even remember your name.',
        ],
      ],
      friezabase: [
        ['goku', 'Then you should have spent some of it learning manners.'],
        ['friezabase', 'Manners? I will teach you some, Son Goku. Slowly.'],
      ],
      frieza: [
        ['frieza', 'You forced my hand. Behold — GOLDEN FRIEZA!'],
        ['goku', "Then I'll go beyond God."],
      ],
    },
    surviveTalk: [
      [
        'friezagohan',
        'Enough. I did not crawl out of Hell to play with children.',
        () => friezaScene(0),
      ],
      ['gohan', "I can't stop that one... Dad... Vegeta... anyone!"],
      ['piccolo', 'GOHAN! GET DOWN!', () => friezaScene(1)],
      ['gohan', 'Piccolo! No... no, hold on, please...'],
      [
        'goku',
        "Sorry we're late, son. Whis made us finish our set first. Eat this and rest. Vegeta and I have it from here.",
        () => friezaScene(2),
      ],
      [
        'vegeta',
        'Frieza. You came to the one planet with two Saiyans on it. That was stupid, even for you.',
      ],
      [
        'friezabase',
        'Son Goku. Four months in Hell, and I spent every minute of them thinking about you.',
      ],
    ],
    outro: [
      ['goku', 'Back to Hell, Frieza. And stay there this time.'],
      [
        'gohan',
        "Dad... thank you. Next time, I'll be ready before you get here.",
      ],
      ['beerus', 'A tournament against Universe 6. Be ready.'],
    ],
  },
  {
    name: 'Universe 6 Tournament',
    place: 'The Nameless Planet',
    theme: 'arena',
    tier: 2,
    mw: 28,
    mh: 20,
    roster: { botamo: 1, frost: 1, magetta: 1, cabba: 1 },
    bosses: ['hit'],
    intro: [
      [
        'champa',
        'Universe 6 versus Universe 7! Botamo, Frost, Magetta, Cabba — crush them!',
      ],
      [
        'goku',
        "Botamo's belly bounces punches. Frost hides a needle. Magetta can't be moved. And a Saiyan? This will be fun.",
      ],
    ],
    midTalk: [
      ['cabba', 'You turned your hair gold. Please, teach me how!'],
      ['goku', 'Get angry, Cabba. Really angry. Then we will talk.'],
    ],
    bossTalk: {
      hit: [
        ['hit', "I am Hit. I don't lose."],
        ['goku', 'Time Skip, huh? Then I just have to be faster.'],
      ],
    },
    outro: [
      ['hit', 'Heh. You are interesting, Son Goku. Next time, we finish this.'],
      [
        'whis',
        'Lord Beerus, the Supreme Kai of Universe 10 has invited us for tea.',
      ],
    ],
  },
  {
    name: 'Universe 10',
    place: "Gowasu's Temple",
    theme: 'kai',
    tier: 2,
    mw: 28,
    mh: 20,
    roster: {},
    bosses: ['zamasu0'],
    intro: [
      [
        'gowasu',
        'Welcome. My apprentice Zamasu has questions about mortals. Perhaps a sparring match will answer them.',
      ],
      [
        'zamasu0',
        'Mortals break everything they touch. Show me why the gods tolerate you.',
      ],
      ['goku', 'Easy. We get back up. Come on, let us spar!'],
    ],
    bossTalk: {
      zamasu0: [
        ['zamasu0', 'This strength in a mortal... it should not exist.'],
        [
          'goku',
          'You are holding back a lot of anger. That is dangerous for a Kai.',
        ],
      ],
    },
    outro: [
      [
        'beerus',
        'That apprentice has murder in his eyes. I am ending this now.',
      ],
      [
        'whis',
        'In this timeline, perhaps. Lord Beerus, time has more than one road.',
      ],
      ['trunks', 'Goku... I came from the future. It is dying.'],
    ],
  },
  {
    name: 'Future Trunks',
    place: 'A Ruined Future',
    theme: 'ruins',
    tier: 3,
    mw: 40,
    mh: 30,
    roster: { blackclone: 11 },
    reinforce: { blackclone: 6 },
    bosses: ['black', 'zamasu'],
    intro: [
      [
        'trunks',
        'Goku Black did all of this. His scythe tears rifts that spawn clones.',
      ],
      ['goku', 'Then we cut through the clones and find him.'],
    ],
    midTalk: [
      [
        'mai',
        'The resistance is out of food and medicine. Please, end this quickly.',
      ],
      ['trunks', 'Hold on, Mai. We are close. I can feel his ki.'],
    ],
    bossTalk: {
      black: [
        ['black', 'Ah, Son Goku. Come — let me kill you with your own body.'],
      ],
      zamasu: [
        ['zamasu', 'Fusion! Behold justice incarnate — FUSED ZAMASU!'],
        ['goku', 'Immortal or not, you are going down.'],
      ],
    },
    outro: [
      ['trunks', 'It is over. Thank you, Goku.'],
      ['priest', 'Son Goku. The Omni-King would like to see you fight again.'],
    ],
  },
  {
    name: "Zeno's Exhibition",
    place: 'Palace of the Omni-King',
    theme: 'palace',
    tier: 3,
    mw: 32,
    mh: 24,
    roster: { u9fighter: 8 },
    reinforce: { u9fighter: 4 },
    bosses: ['basil', 'lavender', 'bergamo'],
    intro: [
      [
        'priest',
        'An exhibition match: Universe 7 against the wolves of Universe 9.',
      ],
      ['zeno', 'Fight! Fight! Make it a fun one!'],
      [
        'bergamo',
        'Three brothers, one pack. You will not leave this arena standing.',
      ],
    ],
    midTalk: [
      ['basil', 'Lavender, he is faster than the scouts said.'],
      ['lavender', 'Then we slow him down. Breathe deep, Saiyan.'],
    ],
    bossTalk: {
      basil: [['basil', 'Basil of the Trio de Dangers! Try to keep up!']],
      lavender: [
        [
          'lavender',
          'My brother was the warm-up. My poison is the main course.',
        ],
      ],
      bergamo: [
        [
          'bergamo',
          'Every hit you land only makes me stronger. Go on. Hit me.',
        ],
        ['goku', 'Then I will finish you with one.'],
      ],
    },
    outro: [
      [
        'zeno',
        'That was so fun! Everyone should fight! A tournament of ALL the universes!',
      ],
      ['priest', 'The Tournament of Power. Losing universes will be erased.'],
    ],
  },
  {
    name: 'Tournament of Power: Opening Clash',
    place: 'World of Void',
    theme: 'void',
    tier: 4,
    mw: 40,
    mh: 30,
    roster: {
      u2fighter: 6,
      u4shadow: 4,
      scuttler: 2,
      sellsword: 2,
      lasher: 2,
    },
    reinforce: { u2fighter: 4, u4shadow: 2 },
    bosses: ['kale', 'kefla'],
    intro: [
      ['priest', 'Forty-eight minutes. Eighty fighters. Begin!'],
      [
        'goku',
        'Universe 2 is coming from the front and something I can barely see is coming from the side. Great.',
      ],
    ],
    midTalk: [
      ['kale', 'Stay away from Caulifla... STAY AWAY!'],
      [
        'goku',
        'Her ki just exploded. Whatever she is, she is not holding back anymore.',
      ],
    ],
    bossTalk: {
      kale: [['kale', 'I will crush you!']],
      kefla: [
        [
          'kefla',
          'Kale and Caulifla, fused. Call me Kefla. You are done, Universe 7.',
        ],
        [
          'goku',
          'My body feels light... like it already knows where you will be.',
        ],
      ],
    },
    outro: [
      [
        'whis',
        'Did you see that? For a moment he moved without thinking. Ultra Instinct.',
      ],
      ['beerus', 'Even gods struggle with that technique. Keep it up, Goku.'],
    ],
  },
  {
    name: 'Tournament of Power: Final Three',
    place: 'World of Void',
    theme: 'void',
    tier: 5,
    mw: 40,
    mh: 30,
    roster: { trooper: 9, dyspo: 2, brute: 2, gunner: 2 },
    reinforce: { trooper: 6, dyspo: 1 },
    bosses: ['toppo', 'jiren'],
    intro: [
      ['toppo', 'Pride Troopers, for justice! Goku of Universe 7 is mine!'],
      ['goku', 'Only Universe 11 left. Jiren has not moved once.'],
    ],
    midTalk: [
      [
        'vegeta',
        "Kakarot! I knocked out Toppo's rabbit. The big one is yours.",
      ],
      [
        'goku',
        'Thanks, Vegeta. Save some strength. We will need it for Jiren.',
      ],
    ],
    bossTalk: {
      toppo: [
        ['toppo', 'I cast aside justice. I will become a God of Destruction!'],
      ],
      jiren: [
        ['jiren', 'Your strength is meaningless before me.'],
        ['goku', "Then I'll go beyond even that."],
      ],
    },
    outro: [
      ['jiren', '...So this is the power of trusting others.'],
      ['goku', 'Universe 7 wins! Thanks, Frieza, 17... everyone.'],
      [
        'whis',
        'Rest while you can. A ship just landed in the frozen north, and it carries a Saiyan.',
      ],
    ],
  },
  {
    name: 'Broly',
    place: 'The Frozen Wastes',
    theme: 'ice',
    tier: 6,
    mw: 40,
    mh: 30,
    roster: { soldier: 8, tagoma: 2, lasher: 2, brute: 1 },
    reinforce: { soldier: 6 },
    bosses: ['broly', 'brolyberserk'],
    intro: [
      [
        'friezabase',
        'Son Goku. I brought a friend. He has never been in a real fight, so do be gentle.',
      ],
      [
        'paragus',
        'Broly! That is the Saiyan who took everything from us. Show him our wrath!',
      ],
      ['goku', 'Hey, big guy. You do not have to do what they say.'],
    ],
    midTalk: [
      [
        'vegeta',
        'I will take the first round, Kakarot. Watch how a prince fights.',
      ],
      ['goku', 'He just threw Vegeta through a glacier. My turn.'],
    ],
    bossTalk: {
      broly: [['broly', '...Hurt.']],
      brolyberserk: [
        [
          'friezabase',
          'Oh my. He has lost all control. Even I am backing away.',
        ],
        ['goku', 'Broly! Snap out of it! I do not want to hurt you!'],
      ],
    },
    outro: [
      ['goku', 'Go home, Broly. Nobody is going to make you fight again.'],
      [
        'friezabase',
        'Sentimental fool. I will be back for a rematch, Son Goku.',
      ],
    ],
    finisher: 'FULL-POWER KAMEHAMEHA!',
    winTitle: 'PEACE RETURNS',
    winText:
      'Broly is sent home to Vampa, Frieza retreats, and Earth is safe again.',
  },
];
